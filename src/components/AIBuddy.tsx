import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue } from "motion/react";
import { X, Send, Loader2, Volume2, VolumeX } from "lucide-react";
import { Live2DCharacter, MicaFaceSnapshot } from "./Live2DCharacter";

interface BuddyMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

// Fixed footprint of the whole floating widget (mute button + character, side by side).
// Drag boundaries are computed from these exact numbers rather than measured off the
// DOM (getBoundingClientRect), because that measured box used to change size whenever
// the bored speech bubble popped in/out, which is what made dragging feel like it was
// catching on an invisible edge. Fixed numbers = perfectly smooth, predictable bounds.
const CHARACTER_SIZE = 150;
const MUTE_BUTTON_SIZE = 40;
const WIDGET_GAP = 10;
const WIDGET_WIDTH = MUTE_BUTTON_SIZE + WIDGET_GAP + CHARACTER_SIZE;
const WIDGET_HEIGHT = CHARACTER_SIZE;
const WIDGET_MARGIN = 16;

// Playful "I'm bored" lines shown above Mica when she's been idle for a while.
// The line itself is just a nudge — actual chat replies come live from the AI. Her
// spoken reaction (the cute Japanese voice-acting clips baked into the Live2D model)
// plays automatically off of the Tap/wave motion triggered below — see Live2DCharacter.
const BORED_LINES = [
  "I'm getting bored... talk to me? 🥱",
  "Anyone there? I'm bored 😴",
  "Bored... click me! 👀",
  "Hmm, kind of quiet here 🥱",
];

const DEFAULT_VOICE_INTERVAL_MS = 15000;

/** Reads the Mica Voice Alerts settings saved from the Settings page
 *  (mica_voice_enabled / mica_voice_interval_ms), with sane fallbacks. */
function readMicaVoiceSettings() {
  if (typeof window === "undefined") {
    return { enabled: true, intervalMs: DEFAULT_VOICE_INTERVAL_MS };
  }
  const enabled = localStorage.getItem("mica_voice_enabled") !== "false";
  const storedInterval = parseInt(localStorage.getItem("mica_voice_interval_ms") || "", 10);
  const intervalMs = Number.isFinite(storedInterval) && storedInterval > 0 ? storedInterval : DEFAULT_VOICE_INTERVAL_MS;
  return { enabled, intervalMs };
}

/** Whether Mica is shown at all (Settings page "Mica Character" toggle). Distinct from
 *  the voice-only mute above — turning this off hides the floating character entirely,
 *  leaving the right side of the screen clear. */
function readMicaWidgetEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem("mica_widget_enabled") !== "false";
}

const AIBuddy: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isBored, setIsBored] = useState(false);
  const [isGreeting, setIsGreeting] = useState(false);
  const [boredLine, setBoredLine] = useState(BORED_LINES[0]);
  const [messages, setMessages] = useState<BuddyMessage[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [voiceSettings, setVoiceSettings] = useState(readMicaVoiceSettings);
  const [widgetEnabled, setWidgetEnabled] = useState(readMicaWidgetEnabled);

  const boredTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const voiceSettingsRef = useRef(voiceSettings);
  voiceSettingsRef.current = voiceSettings;
  // Tracks where/when a press started, so pointer-up can tell a genuine tap
  // apart from a drag (see the tap-detection comment further below).
  const pointerDownPos = useRef<{ x: number; y: number; time: number } | null>(null);

  // Drag state for the floating buddy. dragX/dragY are absolute left/top pixel
  // coordinates (not an offset from a CSS anchor) — this and the numeric dragBounds
  // below (rather than a ref measured via getBoundingClientRect) are what make the
  // dragging itself smooth and never "stick" partway across the screen. Living at
  // component scope (not inside the conditionally-rendered JSX) means wherever the
  // user drags her to stays put across opening/closing the chat panel — closing it
  // brings her back smoothly at exactly that spot instead of snapping to a corner.
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const hasPlacedRef = useRef(false);
  const [dragBounds, setDragBounds] = useState(() => {
    const w = typeof window !== "undefined" ? window.innerWidth : 1024;
    const h = typeof window !== "undefined" ? window.innerHeight : 768;
    return {
      left: WIDGET_MARGIN,
      top: WIDGET_MARGIN,
      right: Math.max(WIDGET_MARGIN, w - WIDGET_WIDTH - WIDGET_MARGIN),
      bottom: Math.max(WIDGET_MARGIN, h - WIDGET_HEIGHT - WIDGET_MARGIN),
    };
  });

  // Places her in the bottom-right corner on first mount, and re-clamps her position
  // whenever the window is resized/rotated so she's never dragged off-screen.
  useEffect(() => {
    const place = () => {
      const bounds = {
        left: WIDGET_MARGIN,
        top: WIDGET_MARGIN,
        right: Math.max(WIDGET_MARGIN, window.innerWidth - WIDGET_WIDTH - WIDGET_MARGIN),
        bottom: Math.max(WIDGET_MARGIN, window.innerHeight - WIDGET_HEIGHT - WIDGET_MARGIN),
      };
      setDragBounds(bounds);
      if (!hasPlacedRef.current) {
        dragX.set(bounds.right);
        dragY.set(bounds.bottom);
        hasPlacedRef.current = true;
      } else {
        dragX.set(Math.min(Math.max(dragX.get(), bounds.left), bounds.right));
        dragY.set(Math.min(Math.max(dragY.get(), bounds.top), bounds.bottom));
      }
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pick up live changes made on the Settings page (same tab via our custom event,
  // other tabs via the native "storage" event) without needing a page reload.
  useEffect(() => {
    const refresh = () => setVoiceSettings(readMicaVoiceSettings());
    const refreshWidget = () => setWidgetEnabled(readMicaWidgetEnabled());
    window.addEventListener("mica-voice-settings-changed", refresh);
    window.addEventListener("mica-widget-settings-changed", refreshWidget);
    window.addEventListener("storage", refresh);
    window.addEventListener("storage", refreshWidget);
    return () => {
      window.removeEventListener("mica-voice-settings-changed", refresh);
      window.removeEventListener("mica-widget-settings-changed", refreshWidget);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("storage", refreshWidget);
    };
  }, []);

  const scheduleNextBoredJump = useCallback(() => {
    if (boredTimerRef.current) clearTimeout(boredTimerRef.current);
    boredTimerRef.current = setTimeout(() => {
      const line = BORED_LINES[Math.floor(Math.random() * BORED_LINES.length)];
      setBoredLine(line);
      setIsBored(true);
      // Her spoken reaction is the Live2D model's own voice clip, triggered by the
      // `bounce`/`wave` props below — no separate speech call needed here.
      // She jumps + waves briefly, then settles back into idle breathing
      setTimeout(() => setIsBored(false), 2400);
      scheduleNextBoredJump();
    }, voiceSettingsRef.current.intervalMs);
  }, []);

  useEffect(() => {
    // Don't bother the user with idle jumps while the chat panel is open, or at all
    // once she's been turned off from Settings.
    if (!widgetEnabled) {
      if (boredTimerRef.current) clearTimeout(boredTimerRef.current);
      setIsBored(false);
      setIsOpen(false);
      return;
    }
    if (!isOpen) {
      scheduleNextBoredJump();
    } else {
      if (boredTimerRef.current) clearTimeout(boredTimerRef.current);
      setIsBored(false);
    }
    return () => {
      if (boredTimerRef.current) clearTimeout(boredTimerRef.current);
    };
  }, [isOpen, scheduleNextBoredJump, voiceSettings, widgetEnabled]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, isOpen]);

  const handleOpen = () => {
    setIsOpen(true);
    setIsBored(false);
    // Little greeting wave the moment the chat opens
    setIsGreeting(true);
    setTimeout(() => setIsGreeting(false), 1000);
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: "Hey! I'm Mica 🙂 Talk to me about anything, in any language you like.",
        },
      ]);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isThinking) return;

    const userMsg: BuddyMessage = { id: `u_${Date.now()}`, role: "user", content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsThinking(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/bot/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          systemInstruction:
            "You are Mica, a cheerful, slightly playful AI companion who lives as a small animated character inside a chat app. " +
            "You just told the user you were bored, and now they've come to talk to you. Be warm, friendly, and genuinely helpful with " +
            "whatever the user brings up — questions, problems, venting, random chat, anything. Keep replies concise and natural. " +
            "Default to English. If the user writes to you in another language (Bengali, Banglish, or anything else), you're free to reply in that language too, but English is your baseline voice — never Japanese.",
        }),
      });

      if (!res.ok) throw new Error(`Request failed: ${res.status}`);

      const data = await res.json();
      const replyText: string =
        data.choices?.[0]?.message?.content?.trim() || "Sorry, I didn't quite catch that — can you say it again?";

      setMessages((prev) => [...prev, { id: `a_${Date.now()}`, role: "assistant", content: replyText }]);
    } catch (err) {
      console.error("Mica chat failed:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: "Hmm, I couldn't respond just now. Mind trying again in a moment?",
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  // Toggles her voice on/off — the same "mica_voice_enabled" flag the Settings page
  // uses, so this button and the Settings toggle always agree with each other.
  // stopPropagation keeps this click from bubbling up into the widget's own
  // onClick (which opens the chat) and from starting a drag on the parent.
  const handleToggleVoice = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    const next = !voiceSettings.enabled;
    localStorage.setItem("mica_voice_enabled", String(next));
    window.dispatchEvent(new Event("mica-voice-settings-changed"));
  };

  if (!widgetEnabled) return null;

  return (
    <>
      {/* Mica standing in the empty space on the right side. We track pointer-down
          position/time ourselves and only call handleOpen() on pointer-up if the
          pointer barely moved and released quickly — i.e. a genuine tap. This is
          deliberately NOT Motion's built-in `drag` + `onClick` combo: that heuristic
          still let slow/small drags (and, on some browsers, hover-then-release)
          fire onClick, popping the chat open unintentionally. Manual thresholds are
          fully predictable: hovering never opens her, and any real drag — fast or
          slow — never opens her either, only a stationary tap does. */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            key="mica-floating-buddy"
            drag
            dragMomentum={false}
            dragElastic={0.04}
            dragConstraints={dragBounds}
            onPointerDown={(e) => {
              pointerDownPos.current = { x: e.clientX, y: e.clientY, time: Date.now() };
            }}
            onPointerUp={(e) => {
              const start = pointerDownPos.current;
              pointerDownPos.current = null;
              if (!start) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              const distance = Math.sqrt(dx * dx + dy * dy);
              const elapsed = Date.now() - start.time;
              // Only a near-stationary, quick press counts as a tap.
              if (distance < 6 && elapsed < 500) {
                handleOpen();
              }
            }}
            style={{ x: dragX, y: dragY, touchAction: "none" }}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 340, damping: 30, mass: 0.6 }}
            title="Chat with Mica"
            className="fixed left-0 top-0 z-[70] select-none cursor-grab active:cursor-grabbing"
          >
            {/* Bored speech bubble — absolutely positioned so popping in/out never
                changes the widget's own footprint (drag math stays exact). */}
            <AnimatePresence>
              {isBored && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.9 }}
                  className="absolute bottom-full right-0 mb-2 max-w-[170px] bg-[#121c25] border border-[#7cb6ec]/40 text-[#eff6fc] text-[11px] leading-snug rounded-2xl rounded-br-none px-3 py-2 shadow-xl pointer-events-none"
                >
                  {boredLine}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-end gap-2.5" style={{ width: WIDGET_WIDTH, height: WIDGET_HEIGHT }}>
              {/* Premium glass mute toggle — sits just to her left and travels with
                  her whenever the widget is dragged. stopPropagation on pointerDown
                  keeps a press here from starting a drag on the whole widget. */}
              <motion.button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={handleToggleVoice}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.9 }}
                title={voiceSettings.enabled ? "Mute Mica" : "Unmute Mica"}
                className="shrink-0 mb-3 w-10 h-10 rounded-full flex items-center justify-center border border-white/15 bg-[#121c25]/70 backdrop-blur-md shadow-[0_4px_18px_rgba(0,0,0,0.5)] cursor-pointer hover:border-[#7cb6ec]/50 transition-colors"
              >
                {voiceSettings.enabled ? (
                  <Volume2 className="w-4 h-4 text-sky-200" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#7c96ae]" />
                )}
              </motion.button>

              <div className="drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]">
                <Live2DCharacter
                  width={CHARACTER_SIZE}
                  height={CHARACTER_SIZE}
                  focus="face"
                  bounce={isBored}
                  wave={isBored}
                  lively={!isBored}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-in chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
            className="fixed top-0 right-0 h-full w-full sm:w-[380px] bg-[#0a1016] border-l border-[#1d2c3a]/80 z-[80] flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1d2c3a]/60 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="border border-[#7cb6ec]/40 rounded-full shrink-0 overflow-hidden w-9 h-9">
                  <MicaFaceSnapshot size={36} />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Mica</p>
                  <p className="text-[10px] text-[#7c96ae] font-mono uppercase tracking-wider">
                    {isThinking ? "Typing..." : "Speaks any language"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#121c25] text-[#7c96ae] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mica stands inside the panel header area too, waving hello on open */}
            <div className="flex justify-center pt-4 pb-2 shrink-0 border-b border-[#121c25]/60 bg-gradient-to-b from-[#0f1f2e]/60 to-transparent">
              <Live2DCharacter
                width={190}
                height={190}
                focus="face"
                wave={isGreeting}
                thinking={isThinking}
                lively={!isGreeting && !isThinking}
              />
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-[#0a1016]">
              {messages.map((m) => (
                <div key={m.id} className={`flex items-end gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  {m.role === "assistant" && (
                    <div className="shrink-0 border border-[#7cb6ec]/20 rounded-full overflow-hidden w-6 h-6">
                      <MicaFaceSnapshot size={24} />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs leading-relaxed break-words whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-gradient-to-tr from-[#7cb6ec] to-[#5597d4] text-white rounded-br-none"
                        : "bg-[#0f1e2d]/90 border border-white/5 text-[#eff6fc] rounded-bl-none"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {isThinking && (
                <div className="flex items-end gap-2 justify-start">
                  <div className="shrink-0 border border-[#7cb6ec]/20 rounded-full overflow-hidden w-6 h-6">
                    <MicaFaceSnapshot size={24} />
                  </div>
                  <div className="bg-[#0f1e2d]/90 border border-white/5 text-[#9cb7d0] rounded-2xl rounded-bl-none px-3 py-2 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span className="text-[10px] font-mono uppercase tracking-wider">Thinking</span>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-[#1d2c3a]/60 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Say anything, in any language..."
                className="flex-1 bg-[#071828]/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-[#deecfa] placeholder-sky-300/20 focus:outline-none focus:border-[#7cb6ec]/50 focus:ring-1 focus:ring-[#7cb6ec]/30 transition-all font-sans"
              />
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className="p-2.5 rounded-xl bg-gradient-to-tr from-[#7cb6ec] to-[#5597d4] text-white hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIBuddy;
