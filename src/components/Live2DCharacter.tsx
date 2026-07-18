import React, { useEffect, useRef, useState } from "react";
import { MicaAvatar } from "./MicaCharacter";

/**
 * Shared "face snapshot" cache — a single PNG captured off of the first `focus="face"`
 * Live2D instance that finishes rendering (in practice: the header avatar). Small avatar
 * spots that repeat a lot (one per chat message) reuse this cached image via
 * <MicaFaceSnapshot /> below instead of each spinning up their own full PIXI Application —
 * every Live2D instance owns a real WebGL context, and browsers cap how many of those can
 * exist at once (commonly ~16), so one-per-message would eventually start silently
 * breaking older ones exactly like the header avatar did before this fix.
 */
let cachedFaceSnapshot: string | null = null;
const snapshotListeners = new Set<(url: string) => void>();

function publishFaceSnapshot(url: string) {
  cachedFaceSnapshot = url;
  snapshotListeners.forEach((fn) => fn(url));
}

/**
 * Live2D-powered character, replacing the old hand-drawn SVG chibi (MicaCharacter.tsx).
 *
 * Uses pixi-live2d-display (https://github.com/guansss/pixi-live2d-display) on top of
 * pixi.js to render a real Cubism 4 Live2D model — the same tech behind most VTuber /
 * AI-companion "buddy" characters. Breathing, blinking, and idle sway all come free from
 * the model's built-in "Idle" motion group + physics rig, so it reads as genuinely alive
 * instead of a manually keyframed drawing.
 *
 * Model: Live2D's official free sample "Haru" (Cubism 4), redistributed under Live2D's
 * Free Material License, loaded from the pixi-live2d-display test-assets CDN mirror. Swap
 * MODEL_URL below to point at a self-hosted model (recommended for production — the CDN
 * mirror is a demo asset, not meant for production traffic) or a different character.
 *
 * Requires (see index.html): the Cubism Core runtime script tag loaded globally before
 * this component mounts.
 */

const MODEL_URL =
  "https://cdn.jsdelivr.net/gh/guansss/pixi-live2d-display/test/assets/haru/haru_greeter_t03.model3.json";

// Expression names defined on the Haru sample model (see its .model3.json "Expressions" list).
const EXPRESSION_HAPPY = "f01";
const EXPRESSION_EXCITED = "f03";
const EXPRESSION_THINKING = "f05";

let librariesPromise: Promise<{ PIXI: any; Live2DModel: any }> | null = null;

// Reference to the loaded SoundManager, kept at module scope so the "Mica Voice" toggle
// on the Settings page can mute/unmute her built-in voice clips live, without needing to
// reload the model. This is her actual voice — the cute Japanese voice-acting lines that
// ship with the "Haru" sample model, played automatically alongside her motions (Tap,
// idle jumps, greeting wave, etc.) — kept on by default rather than replaced with
// synthetic browser text-to-speech, which is what sounded flat/robotic before.
let soundManagerRef: any = null;
let voiceListenerAttached = false;

function readMicaVoiceEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem("mica_voice_enabled") !== "false";
}

function syncVoiceVolume() {
  if (!soundManagerRef) return;
  try {
    soundManagerRef.volume = readMicaVoiceEnabled() ? 1 : 0;
  } catch {
    // non-critical — worst case her voice clips keep whatever volume they already had
  }
}

/** Loads pixi.js + pixi-live2d-display exactly once and wires the global PIXI reference
 *  the way pixi-live2d-display expects (it auto-registers its Ticker/interaction plugins
 *  off of a global `window.PIXI`), regardless of how many <Live2DCharacter /> instances
 *  end up mounted across the app. */
function loadLibraries() {
  if (!librariesPromise) {
    librariesPromise = (async () => {
      const PIXI = await import("pixi.js");
      (window as any).PIXI = PIXI;
      // @ts-ignore — pixi-live2d-display/cubism4 has no bundled TS types for this subpath
      const live2d = await import("pixi-live2d-display/cubism4");
      try {
        // Make sure sound playback itself is enabled (some builds default this off).
        if (live2d.config) {
          live2d.config.sound = true;
        }
        if (live2d.SoundManager) {
          soundManagerRef = live2d.SoundManager;
          syncVoiceVolume();
          if (!voiceListenerAttached && typeof window !== "undefined") {
            voiceListenerAttached = true;
            window.addEventListener("mica-voice-settings-changed", syncVoiceVolume);
            window.addEventListener("storage", syncVoiceVolume);
          }
        }
      } catch (voiceSetupErr) {
        console.warn("Could not set up Mica's voice clips:", voiceSetupErr);
      }
      return { PIXI, Live2DModel: live2d.Live2DModel };
    })();
  }
  return librariesPromise;
}

// The Cubism Core runtime is a single global engine (window.Live2DCubismCore) that gets
// started up the first time any model is parsed. When two <Live2DCharacter /> instances
// mount at the same moment (e.g. the header avatar + the big panel character both appear
// the instant the chat panel opens), calling Live2DModel.from() on both at once races
// against that shared global init and one of them can silently fail to render (shows up
// as a blank/black canvas). Funneling every load through this one queue forces them to
// happen one after another instead, which avoids the race entirely.
let modelLoadQueue: Promise<any> = Promise.resolve();
function queueModelLoad(Live2DModel: any, url: string, options?: Record<string, unknown>): Promise<any> {
  const runLoad = () => Live2DModel.from(url, options);
  const result = modelLoadQueue.then(runLoad, runLoad);
  // Keep the queue alive even if this particular load fails, so later loads aren't stuck
  // waiting on a rejected promise forever.
  modelLoadQueue = result.catch(() => {});
  return result;
}

interface Live2DCharacterProps {
  width?: number;
  height?: number;
  /** Big "I'm bored" nudge — plays a tap motion + an excited expression, briefly. */
  bounce?: boolean;
  /** Greeting wave when the chat panel opens — plays a tap motion + a happy expression. */
  wave?: boolean;
  /** AI is composing a reply — swaps to a thinking expression until it clears. */
  thinking?: boolean;
  /** "full" frames the whole standing character (default). "face" zooms in tight on the
   *  head/shoulders — used for small round avatar spots (header icon, chat bubbles) where
   *  a distant full-body shot would just look like an unrecognizable smudge. */
  focus?: "full" | "face";
  /** When true, throws in small random micro-expressions every several seconds while
   *  nothing else is happening (no bounce/wave/thinking), so she reads as breathing and
   *  reacting on her own instead of sitting frozen between interactions. */
  lively?: boolean;
  className?: string;
  onTap?: () => void;
}

export const Live2DCharacter: React.FC<Live2DCharacterProps> = ({
  width = 140,
  height = 220,
  bounce = false,
  wave = false,
  thinking = false,
  focus = "full",
  lively = false,
  className = "",
  onTap,
}) => {
  // A wrapper div, not a <canvas>, is what we hold a ref to. PIXI creates its own fresh
  // <canvas> internally on every effect run and we mount that into the wrapper. This
  // matters because React 19 runs effects twice in development (mount → cleanup →
  // mount); if two PIXI.Application instances are ever pointed at the *same* physical
  // canvas element, the browser only ever gives out one WebGL context for that canvas,
  // so the second Application's renderer ends up fighting the first one for GL resources
  // (textures/buffers get created under one context and used under the other) — which is
  // exactly the "object does not belong to this context" flood. A brand-new canvas per
  // mount sidesteps the problem entirely, in dev and in production alike.
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<any>(null);
  const modelRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // Mouse-over blush: a soft pink glow on her cheeks while the cursor is over her face.
  const [hovering, setHovering] = useState(false);
  // Tap-on-head "shy" reaction: a stronger blush + a brief bashful head-dip, then she
  // settles back. Purely a CSS reaction layered on top of the Live2D canvas — the model's
  // own physics/idle rig would fight and win against directly poking its internal
  // parameters every frame, so this fakes the same feeling with a transform instead.
  const [shy, setShy] = useState(false);
  const shyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mount: spin up a PIXI application scoped to this canvas and load the Live2D model into it.
  useEffect(() => {
    let cancelled = false;
    let app: any = null;

    (async () => {
      try {
        const { PIXI, Live2DModel } = await loadLibraries();
        if (cancelled || !containerRef.current) return;

        app = new PIXI.Application({
          width,
          height,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
        });
        if (cancelled) {
          app.destroy(true, { children: true });
          return;
        }
        appRef.current = app;
        containerRef.current.appendChild(app.view as HTMLCanvasElement);

        // autoInteract turns on pointer tracking (her gaze/head subtly follows the cursor)
        // and tap hit-testing, on top of the breathing/blink physics she already gets for
        // free from the model rig — this is what actually sells "she's watching you" rather
        // than just idling in place.
        const model = await queueModelLoad(Live2DModel, MODEL_URL, { autoInteract: true });
        if (cancelled) {
          model.destroy();
          return;
        }

        modelRef.current = model;
        app.stage.addChild(model);

        // Capture native size *before* touching scale, since width/height getters reflect the
        // current scale — reading them again after scaling would double-apply it.
        const nativeWidth = model.width;
        const nativeHeight = model.height;

        // Baseline "fit the whole body in frame" scale — this is proven correct (it's what
        // the full-body character uses), so the face crop below is built as a zoom-in *from*
        // this reference point rather than an independent guess at the model's pixel layout.
        const fullBodyScale = Math.min(width / nativeWidth, height / nativeHeight);

        if (focus === "face") {
          // Zoom tight on the head/shoulders instead of showing the whole standing body —
          // for small round avatar spots, a distant full-body shot just reads as a blur.
          // FACE_ZOOM controls how much tighter than the full-body fit this is, and
          // HEAD_CENTER_Y is roughly how far down from the top of the model canvas the
          // head sits, as a fraction of total model height. Cubism artboards usually have
          // blank padding above the character for hair/physics motion range, so this is a
          // starting estimate — nudge HEAD_CENTER_Y up (smaller) if the crop is showing
          // empty space above the head, or down (larger) if it's showing chest/shoulders
          // instead of the face.
          const FACE_ZOOM = 5;
          const HEAD_CENTER_Y = 0.14;
          const scale = fullBodyScale * FACE_ZOOM;
          model.scale.set(scale);
          model.x = (width - nativeWidth * scale) / 2;
          model.y = height / 2 - HEAD_CENTER_Y * nativeHeight * scale;
        } else {
          // Fit + anchor to the bottom-center of the canvas, like a character standing in frame.
          model.scale.set(fullBodyScale);
          model.x = (width - nativeWidth * fullBodyScale) / 2;
          model.y = height - nativeHeight * fullBodyScale;
        }

        model.on("hit", () => {
          model.motion("Tap");
          onTap?.();
          // Bashful reaction: eyes-down head dip + full blush, then back to normal.
          if (shyTimeoutRef.current) clearTimeout(shyTimeoutRef.current);
          setShy(true);
          shyTimeoutRef.current = setTimeout(() => setShy(false), 900);
        });

        setReady(true);

        // Capture a reusable snapshot off the first face-crop instance that loads, so
        // repeated small avatar spots (chat bubbles) can reuse a plain <img> instead of
        // each opening their own WebGL context.
        if (focus === "face" && !cachedFaceSnapshot) {
          try {
            app.renderer.render(app.stage);
            const extract = (app.renderer as any).plugins?.extract || (app.renderer as any).extract;
            const snapshotCanvas = extract.canvas(app.stage);
            publishFaceSnapshot(snapshotCanvas.toDataURL("image/png"));
          } catch (snapshotErr) {
            // Non-critical — message bubbles just keep using the SVG fallback if this fails.
            console.warn("Live2D face snapshot capture failed:", snapshotErr);
          }
        }
      } catch (err) {
        // Most likely cause: no network access to the CDN model / Cubism Core script.
        // Fail soft — keep layout stable instead of crashing the chat UI.
        console.error("Live2D model failed to load:", err);
        if (!cancelled) {
          setFailed(true);
          // A PIXI Application may already have been created and its (empty) canvas
          // appended before the failure — without this it's left behind as a permanent
          // blank/black square instead of falling back to the placeholder below.
          if (app) {
            try {
              containerRef.current?.removeChild(app.view as HTMLCanvasElement);
            } catch {
              // already detached — nothing to do
            }
            app.destroy(true, { children: true });
          }
          appRef.current = null;
        }
      }
    })();

    return () => {
      cancelled = true;
      if (shyTimeoutRef.current) clearTimeout(shyTimeoutRef.current);
      modelRef.current?.destroy?.();
      appRef.current?.destroy?.(true, { children: true });
      modelRef.current = null;
      appRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, focus]);

  // React to the "bored" nudge from the parent.
  useEffect(() => {
    if (!ready || !modelRef.current || !bounce) return;
    modelRef.current.motion("Tap");
    modelRef.current.expression(EXPRESSION_EXCITED);
  }, [bounce, ready]);

  // React to the greeting wave from the parent.
  useEffect(() => {
    if (!ready || !modelRef.current || !wave) return;
    modelRef.current.motion("Tap");
    modelRef.current.expression(EXPRESSION_HAPPY);
  }, [wave, ready]);

  // Swap to a "thinking" expression while the AI is composing a reply.
  useEffect(() => {
    if (!ready || !modelRef.current) return;
    modelRef.current.expression(thinking ? EXPRESSION_THINKING : undefined);
  }, [thinking, ready]);

  // Idle "aliveness" loop: while lively is on and nothing else is driving her (no
  // bounce/wave/thinking), flash a random small expression every so often and let it
  // fade back to neutral — reads as her reacting/glancing around on her own instead of
  // sitting frozen between interactions.
  useEffect(() => {
    if (!ready || !lively) return;
    let cancelled = false;
    let flashTimeout: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = () => {
      const delay = 6000 + Math.random() * 8000;
      flashTimeout = setTimeout(() => {
        if (cancelled || !modelRef.current || bounce || wave || thinking) {
          scheduleNext();
          return;
        }
        const pick = [EXPRESSION_HAPPY, EXPRESSION_EXCITED, undefined][Math.floor(Math.random() * 3)];
        modelRef.current.expression(pick);
        flashTimeout = setTimeout(() => {
          if (!cancelled && modelRef.current && !bounce && !wave && !thinking) {
            modelRef.current.expression(undefined);
          }
          scheduleNext();
        }, 1600);
      }, delay);
    };
    scheduleNext();

    return () => {
      cancelled = true;
      if (flashTimeout) clearTimeout(flashTimeout);
    };
  }, [ready, lively, bounce, wave, thinking]);

  // Blush strength: a faint glow just from hovering, a stronger one while shy.
  const blushOpacity = shy ? 0.85 : hovering ? 0.4 : 0;
  // Cheek positions as a fraction of the container, so the overlay lines up whether
  // she's cropped tight on the face or shown full-body (head sits near the top there).
  const cheekTop = focus === "face" ? "42%" : "10%";
  const cheekSize = focus === "face" ? Math.max(width, height) * 0.16 : Math.min(width, height) * 0.09;

  return (
    <div
      className={className}
      style={{ width, height, position: "relative" }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div
        ref={containerRef}
        style={{
          width,
          height,
          cursor: "pointer",
          transform: shy ? "translateY(5%) rotate(-3deg)" : "none",
          transition: "transform 0.35s ease-out",
        }}
      />

      {/* Blush overlay: fades in on hover, fully appears on the bashful head-tap reaction. */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ opacity: blushOpacity, transition: "opacity 0.25s ease" }}
        aria-hidden
      >
        <div
          style={{
            position: "absolute",
            top: cheekTop,
            left: "20%",
            width: cheekSize,
            height: cheekSize * 0.65,
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(120, 190, 255,0.75) 0%, rgba(120, 190, 255,0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: cheekTop,
            right: "20%",
            width: cheekSize,
            height: cheekSize * 0.65,
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(120, 190, 255,0.75) 0%, rgba(120, 190, 255,0) 70%)",
          }}
        />
      </div>

      {!ready && !failed && (
        <div
          className="absolute inset-0 flex items-end justify-center pb-2 pointer-events-none"
          aria-hidden
        >
          <div className="w-8 h-8 rounded-full border-2 border-[#7cb6ec]/30 border-t-[#7cb6ec] animate-spin" />
        </div>
      )}
    </div>
  );
};

export default Live2DCharacter;

/**
 * Lightweight avatar for spots that repeat a lot — chat message bubbles, typing indicator,
 * etc. Shows the shared Live2D face snapshot (see cache above) as a plain <img> once it's
 * available; falls back to the old hand-drawn SVG avatar for the brief moment before that
 * first snapshot has been captured, so nothing ever renders blank.
 */
export const MicaFaceSnapshot: React.FC<{ size?: number; className?: string }> = ({
  size = 24,
  className = "",
}) => {
  const [url, setUrl] = useState<string | null>(cachedFaceSnapshot);

  useEffect(() => {
    if (url) return;
    const listener = (u: string) => setUrl(u);
    snapshotListeners.add(listener);
    return () => {
      snapshotListeners.delete(listener);
    };
  }, [url]);

  if (!url) {
    return <MicaAvatar size={size} className={className} />;
  }

  return (
    <img
      src={url}
      width={size}
      height={size}
      alt="Mica"
      className={`rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
