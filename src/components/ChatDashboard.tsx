import React, { useState, useEffect, useRef } from "react";
import { useChat } from "../context/ChatContext";
import { useCall } from "../context/CallContext";
import { UserProfile, ChatMessage } from "../types";
import { compressImage } from "../utils/image";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  UserPlus,
  Check,
  X,
  Send,
  Image as ImageIcon,
  LogOut,
  User,
  MessageSquare,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Activity,
  Upload,
  Loader2,
  Lock,
  Wallet,
  MoreVertical,
  Shield,
  Info,
  Copy,
  Github,
  Twitter,
  Smile,
  Globe,
  Camera,
  ExternalLink,
  Settings,
  MessageCircle,
  UsersRound,
  Bell,
  CornerUpLeft,
  Mic,
  Square,
  Volume2,
  Play,
  Pause,
  Bot,
  Coins,
  Cpu,
  CreditCard,
  Trash2,
  Pencil,
  Phone,
  Video,
} from "lucide-react";

interface VoiceMessagePlayerProps {
  audioUrl: string;
  isSelf: boolean;
}

const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({ audioUrl, isSelf }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(audioUrl);
    audio.preload = "auto";
    audioRef.current = audio;

    const onLoadedMetadata = () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        return;
      }

      // Chrome/MediaRecorder webm quirk: locally-recorded webm blobs often report
      // duration as Infinity because the container has no proper duration header.
      // Forcing a seek near the end makes the browser compute the real duration,
      // after which we jump back to the start so playback works normally.
      const recoverDuration = () => {
        audio.removeEventListener("timeupdate", recoverDuration);
        if (isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
        audio.currentTime = 0;
      };
      audio.addEventListener("timeupdate", recoverDuration);
      audio.currentTime = 1e7;
    };

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };

    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    // Auto-load
    audio.load();

    return () => {
      audio.pause();
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, [audioUrl]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => {
        console.error("Voice note playback failed:", err);
        setIsPlaying(false);
      });
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || !isFinite(secs)) return "0:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const percentage = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-3 py-1 px-1.5 min-w-[200px] sm:min-w-[240px]">
      <button
        type="button"
        onClick={togglePlay}
        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0 ${
          isSelf 
            ? "bg-white text-[#6d28d9] hover:scale-105 cursor-pointer" 
            : "bg-white text-[#d45577] hover:scale-105 cursor-pointer"
        }`}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        )}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        {/* Progress bar */}
        <div className={`h-1.5 rounded-full relative w-full overflow-hidden bg-white/25`}>
          <div
            className={`h-full rounded-full transition-all duration-100 bg-white`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[9px] opacity-75 font-mono">
          <span className="flex items-center gap-1">
            <Volume2 className="w-2.5 h-2.5" />
            Voice Note
          </span>
          <span>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>
    </div>
  );
};

const DEFAULT_GIFS = [
  { id: "g1", title: "Excited Dance", url: "https://media.giphy.com/media/l3vRlT2WlDM38LeHS/giphy.gif" },
  { id: "g2", title: "Thumbs Up Cute Cat", url: "https://media.giphy.com/media/3ntq5Fx67e6A0/giphy.gif" },
  { id: "g3", title: "Coding Hard", url: "https://media.giphy.com/media/13HgwGsXF0bKCY/giphy.gif" },
  { id: "g4", title: "Mind Blown Space", url: "https://media.giphy.com/media/l0IykG0AM7911MrCM/giphy.gif" },
  { id: "g5", title: "Anime Yes Smile", url: "https://media.giphy.com/media/9G1tb6uVcZvk4/giphy.gif" },
  { id: "g6", title: "Doge Happy Orbit", url: "https://media.giphy.com/media/oBQZfQ2TFD4Sk/giphy.gif" },
  { id: "g7", title: "Shocked Pikachu", url: "https://media.giphy.com/media/3kzWut7TLYg7A/giphy.gif" },
  { id: "g8", title: "SpongeBob Hearts", url: "https://media.giphy.com/media/lTQF0ODLLjhza/giphy.gif" }
];

const DEFAULT_STICKERS = [
  { id: "s1", name: "Thumbs Up", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f44d.svg" },
  { id: "s2", name: "Heart Fire", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u2764.svg" },
  { id: "s3", name: "Rocket", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f680.svg" },
  { id: "s4", name: "Fire", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f525.svg" },
  { id: "s5", name: "Party Popper", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f389.svg" },
  { id: "s6", name: "Eyes", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f440.svg" },
  { id: "s7", name: "Glowing Diamond", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f48e.svg" },
  { id: "s8", name: "Flying Money", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f4b8.svg" },
  { id: "s9", name: "Angry Face", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f621.svg" },
  { id: "s10", name: "Crying Face", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f622.svg" },
  { id: "s11", name: "Laughing Face", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f602.svg" },
  { id: "s12", name: "Sparkles", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u2728.svg" },
  { id: "s13", name: "Alien Monster", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f47e.svg" },
  { id: "s14", name: "Ghost", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f47b.svg" },
  { id: "s15", name: "Crown", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f451.svg" },
  { id: "s16", name: "Crystal Ball", url: "https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u1f52e.svg" }
];

export default function ChatDashboard() {
  const {
    currentUser,
    userProfile,
    friends,
    friendRequests,
    activeChatId,
    activeChatFriend,
    activeChatMessages,
    setActiveChatId,
    updateProfile,
    searchUsers,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    sendMessage,
    toggleReaction,
    deleteMessage,
    editMessage,
    uploadImage,
    logout,
    completeOnboarding,
    appNotifications,
    chatSessions,
    dismissNotification,
    isFriendTyping,
    setTypingStatus,
    triggerBotResponse,
  } = useChat();

  const { startCall } = useCall();

  // Onboarding Screen States
  const [onboardUsername, setOnboardUsername] = useState("");
  const [onboardDisplayName, setOnboardDisplayName] = useState("");
  const [onboardWallet, setOnboardWallet] = useState("");
  const [onboardAvatarSeed, setOnboardAvatarSeed] = useState("");
  const [onboardAvatarStyle, setOnboardAvatarStyle] = useState("bottts");
  const [onboardCustomAvatarUrl, setOnboardCustomAvatarUrl] = useState("");
  const [onboardAvatarType, setOnboardAvatarType] = useState<"dicebear" | "custom">("dicebear");
  const [onboardIsUploading, setOnboardIsUploading] = useState(false);
  const [onboardError, setOnboardError] = useState("");
  const [onboardLoading, setOnboardLoading] = useState(false);

  useEffect(() => {
    if (userProfile && userProfile.onboardingCompleted === false) {
      setOnboardUsername(userProfile.username || "");
      setOnboardDisplayName(userProfile?.displayName || "");
      setOnboardWallet(userProfile.walletAddress || "");
      
      const avUrl = userProfile.avatarUrl || "";
      if (avUrl.includes("api.dicebear.com")) {
        setOnboardAvatarType("dicebear");
        const styleMatch = avUrl.match(/7\.x\/([^/]+)\/svg/);
        setOnboardAvatarStyle(styleMatch ? styleMatch[1] : "bottts");
        const seedMatch = avUrl.match(/seed=([^&]+)/);
        setOnboardAvatarSeed(seedMatch ? seedMatch[1] : `bot_${Math.floor(Math.random() * 1000)}`);
      } else if (avUrl) {
        setOnboardAvatarType("custom");
        setOnboardCustomAvatarUrl(avUrl);
      } else {
        setOnboardAvatarType("dicebear");
        setOnboardAvatarSeed(`bot_${Math.floor(Math.random() * 1000)}`);
      }
    }
  }, [userProfile]);

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardError("");
    setOnboardLoading(true);

    try {
      if (!onboardUsername.trim() || !onboardDisplayName.trim()) {
        throw new Error("Username and Display Name are required");
      }

      const cleanUser = onboardUsername.toLowerCase().trim().replace(/[^a-z0-9_]/g, "");
      if (cleanUser !== onboardUsername.toLowerCase().trim()) {
        throw new Error("Username can only contain alphanumeric characters and underscores");
      }

      const finalAvatarUrl = onboardAvatarType === "custom" && onboardCustomAvatarUrl
        ? onboardCustomAvatarUrl
        : `https://api.dicebear.com/7.x/${onboardAvatarStyle}/svg?seed=${onboardAvatarSeed.trim() || "default"}`;

      await completeOnboarding(
        cleanUser,
        onboardDisplayName.trim(),
        finalAvatarUrl,
        onboardWallet.trim()
      );
    } catch (err: any) {
      setOnboardError(err.message || "Could not complete onboarding configuration.");
    } finally {
      setOnboardLoading(false);
    }
  };

  // Search and invite tab states
  const [searchVal, setSearchVal] = useState("");
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [inviteStatus, setInviteStatus] = useState<{ [uid: string]: string }>({});

  // Profile Edit Modal States
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsPage, setShowSettingsPage] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState("");
  const [avatarSeed, setAvatarSeed] = useState("");
  const [avatarStyle, setAvatarStyle] = useState("bottts");
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const [avatarType, setAvatarType] = useState<"dicebear" | "custom">("dicebear");
  const [editWalletAddress, setEditWalletAddress] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editMoodEmoji, setEditMoodEmoji] = useState("");
  const [editGithubUrl, setEditGithubUrl] = useState("");
  const [editTwitterUrl, setEditTwitterUrl] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // New Preferences & Payment States
  const [notificationSounds, setNotificationSounds] = useState(() => {
    return localStorage.getItem("notification_sounds") !== "false";
  });
  const [doNotDisturb, setDoNotDisturb] = useState(() => {
    return localStorage.getItem("do_not_disturb") === "true";
  });
  const [micaVoiceEnabled, setMicaVoiceEnabled] = useState(() => {
    return localStorage.getItem("mica_voice_enabled") !== "false";
  });
  const [micaWidgetEnabled, setMicaWidgetEnabled] = useState(() => {
    return localStorage.getItem("mica_widget_enabled") !== "false";
  });
  const [micaVoiceIntervalMs, setMicaVoiceIntervalMs] = useState(() => {
    return localStorage.getItem("mica_voice_interval_ms") || "15000";
  });
  const [walletBalance, setWalletBalance] = useState(() => {
    const val = localStorage.getItem("wallet_balance_sol");
    return val ? parseFloat(val).toFixed(2) : "2.50";
  });
  const [activeTipRate, setActiveTipRate] = useState(() => {
    return localStorage.getItem("active_tip_rate") || "0.05";
  });
  const [paymentAutoApprove, setPaymentAutoApprove] = useState(() => {
    return localStorage.getItem("payment_auto_approve") === "true";
  });

  const handleSimulateDeposit = () => {
    const nextBal = (parseFloat(walletBalance) + 1.50).toFixed(2);
    setWalletBalance(nextBal);
    localStorage.setItem("wallet_balance_sol", nextBal);
    showToast("Simulated Airdrop: +1.50 SOL added to your node's wallet!", "success");
  };

  // Expandable Chat Partner Details layout indicator
  const [showDetailsSidebar, setShowDetailsSidebar] = useState(true);

  // Chat Input Text state
  const [msgText, setMsgText] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [activeMessagePopupId, setActiveMessagePopupId] = useState<string | null>(null);

  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [isUploadingVoice, setIsUploadingVoice] = useState(false);
  const recordingTimerRef = useRef<any>(null);

  // GIF and Sticker select modal/popups states
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [gifSearchQuery, setGifSearchQuery] = useState("");
  const [gifResults, setGifResults] = useState<any[]>([]);
  const [isLoadingGifs, setIsLoadingGifs] = useState(false);

  // AI Agent Deployment states
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [agentName, setAgentName] = useState("Sovereign Arb Node v1");
  const [agentModel, setAgentModel] = useState("gemini-2.5-flash");
  const [agentDirective, setAgentDirective] = useState("Maximize arbitrage yields across DEXes, monitor meme liquidity, and report on chain state.");
  const [agentFunding, setAgentFunding] = useState("0.5");
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentLogs, setDeploymentLogs] = useState<string[]>([]);

  // Web3 Secure Payment states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("0.1");
  const [paymentRecipient, setPaymentRecipient] = useState("");
  const [paymentMemo, setPaymentMemo] = useState("Secure state synchronization fee");
  const [paymentSpeed, setPaymentSpeed] = useState("fast");
  const [isPaying, setIsPaying] = useState(false);
  const [paymentStep, setPaymentStep] = useState(0);
  const [paymentTxId, setPaymentTxId] = useState("");

  // Start Voice Recording
  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast("Microphone recording is not supported in this browser/environment", "error");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      } catch (e) {
        // Fallback for Safari/iOS
        try {
          recorder = new MediaRecorder(stream, { mimeType: "audio/mp4" });
        } catch (e2) {
          recorder = new MediaRecorder(stream);
        }
      }
      
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        setVoiceBlob(blob);
        // Clean up tracks
        stream.getTracks().forEach(track => track.stop());
      };

      setAudioChunks([]);
      setMediaRecorder(recorder);
      recorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      setVoiceBlob(null);

      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error("Microphone access failed", err);
      showToast("Could not access microphone: " + (err.message || err), "error");
    }
  };

  // Stop Voice Recording
  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    setIsRecording(false);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  // Cancel Voice Recording without saving
  const cancelRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      // Temporarily overwrite onstop to discard chunks
      mediaRecorder.onstop = () => {
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.stop();
    }
    setIsRecording(false);
    setVoiceBlob(null);
    setMediaRecorder(null);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setRecordingDuration(0);
  };

  // Send the recorded voice message
  const handleSendVoiceMessage = async () => {
    if (!voiceBlob) return;
    setIsUploadingVoice(true);
    try {
      const file = new File([voiceBlob], "voicemessage.webm", { type: voiceBlob.type });
      
      // Upload using FileReader and POST to /api/upload
      const reader = new FileReader();
      const uploadPromise = new Promise<string>((resolve, reject) => {
        reader.onload = async () => {
          try {
            const res = await fetch("/api/upload", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                base64Data: reader.result,
                filename: file.name,
                fileType: file.type,
              }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
              resolve(data.url);
            } else {
              reject(new Error(data.error || "Voice upload failed"));
            }
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = () => reject(new Error("File Reader failed"));
        reader.readAsDataURL(file);
      });

      const audioUrl = await uploadPromise;
      await sendMessage(
        "", 
        undefined, 
        replyingToMessage ? { id: replyingToMessage.id, senderUsername: replyingToMessage.senderUsername, text: replyingToMessage.text } : undefined, 
        audioUrl
      );
      setReplyingToMessage(null);
      setVoiceBlob(null);
      playSendSound();
      showToast("Voice note sent successfully!", "success");
    } catch (err: any) {
      console.error(err);
      showToast("Failed to send voice note: " + err.message, "error");
    } finally {
      setIsUploadingVoice(false);
    }
  };

  // Search GIFs from Giphy
  const searchGifs = async (query: string) => {
    setIsLoadingGifs(true);
    try {
      const apiKey = "dc6zaTOxFJmzC"; // Giphy public beta API key
      const endpoint = query 
        ? `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(query)}&limit=12&rating=g`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${apiKey}&limit=12&rating=g`;
      const res = await fetch(endpoint);
      const data = await res.json();
      if (data && data.data && data.data.length > 0) {
        const gifs = data.data.map((item: any) => ({
          id: item.id,
          title: item.title,
          url: item.images.fixed_height.url,
          previewUrl: item.images.fixed_height_small_still.url,
        }));
        setGifResults(gifs);
      } else {
        // Fallback to defaults
        setGifResults([]);
      }
    } catch (err) {
      console.error("Failed to fetch GIFs:", err);
      setGifResults([]);
    } finally {
      setIsLoadingGifs(false);
    }
  };

  // Trigger loading trending GIFs when GIF picker is shown
  useEffect(() => {
    if (showGifPicker) {
      searchGifs(gifSearchQuery);
    }
  }, [showGifPicker]);

  // Clean up recording timer on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  // Sync DND mode from database
  useEffect(() => {
    if (userProfile && userProfile.dndMode !== undefined) {
      if (userProfile.dndMode !== doNotDisturb) {
        setDoNotDisturb(userProfile.dndMode);
        localStorage.setItem("do_not_disturb", String(userProfile.dndMode));
      }
    }
  }, [userProfile]);

  // Sync recipient username when payment modal is displayed
  useEffect(() => {
    if (showPaymentModal && activeChatFriend) {
      setPaymentRecipient(`@${activeChatFriend.username}`);
    }
  }, [showPaymentModal, activeChatFriend]);

  const executeAgentDeployment = async () => {
    if (isDeploying) return;
    const fundingNum = parseFloat(agentFunding) || 0;
    const currentBal = parseFloat(walletBalance);
    if (fundingNum > currentBal) {
      showToast("Insufficient node wallet balance for deployment funding!", "error");
      return;
    }

    setIsDeploying(true);
    setDeploymentLogs([
      "▶ STARTING SECURE AGENT PROVISIONING...",
      "[VM-NODE] Requesting Virtual Shard allocation...",
    ]);

    const stepLogs = [
      "[SHARD] Virtual Machine shard #82c5 initialized successfully.",
      "[MEM] Allocation: 2.0GB Virtual RAM, 10 Shard compute capacity.",
      "[KEYS] Generating ephemeral ECDSA asymmetric credentials...",
      "[CHAIN] Simulating Solana Smart Contract integration...",
      `[AI] Connecting to Gemini 2.5 Node proxy...`,
      `[AI] Priming intelligence guidelines...`,
      `[FUNDS] Securing ${fundingNum.toFixed(2)} SOL in escrow smart contract...`,
      "▶ BROADCASTING AGENT SIGNATURE TO ORE PROTOCOL...",
      "✓ AGENT DEPLOYMENT COMPLETED SECURELY!"
    ];

    for (let i = 0; i < stepLogs.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 300));
      setDeploymentLogs((prev) => [...prev, stepLogs[i]]);
    }

    // After success, deduct the balance
    const nextBal = (currentBal - fundingNum).toFixed(2);
    setWalletBalance(nextBal);
    localStorage.setItem("wallet_balance_sol", nextBal);

    // Send chat message with metadata tag [AI_AGENT_DEPLOY]
    const payload = {
      name: agentName,
      model: agentModel,
      directive: agentDirective,
      funding: fundingNum.toFixed(2),
      status: "active",
      uptime: "99.98%",
      yield: "+1.25%",
    };
    await sendMessage(`[AI_AGENT_DEPLOY]${JSON.stringify(payload)}`);
    
    showToast(`AI Agent "${agentName}" deployed successfully!`, "success");
    setIsDeploying(false);
    setShowDeployModal(false);
    setDeploymentLogs([]);
  };

  const executeWeb3Payment = async () => {
    if (isPaying) return;
    const amountNum = parseFloat(paymentAmount) || 0;
    const currentBal = parseFloat(walletBalance);
    if (amountNum > currentBal) {
      showToast("Insufficient node wallet balance for this payment!", "error");
      return;
    }

    setIsPaying(true);
    setPaymentStep(1); // Signing

    await new Promise((resolve) => setTimeout(resolve, 1000));
    setPaymentStep(2); // Broadcasting

    await new Promise((resolve) => setTimeout(resolve, 1200));
    setPaymentStep(3); // Confirmed

    await new Promise((resolve) => setTimeout(resolve, 800));

    // Deduct balance
    const nextBal = (currentBal - amountNum).toFixed(2);
    setWalletBalance(nextBal);
    localStorage.setItem("wallet_balance_sol", nextBal);

    // Generate simulated tx signature
    const txId = "0x" + Array.from({length: 40}, () => Math.floor(Math.random()*16).toString(16)).join("");
    setPaymentTxId(txId);

    // Send message with tag [WEB3_PAYMENT]
    const payload = {
      amount: amountNum.toFixed(2),
      memo: paymentMemo || "Services & data state exchange fee",
      recipient: paymentRecipient || `@${activeChatFriend?.username || "peer"}`,
      speed: paymentSpeed === "instant" ? "Instant (Turbo-gas)" : paymentSpeed === "fast" ? "Fast (Priority)" : "Standard",
      txId,
    };
    await sendMessage(`[WEB3_PAYMENT]${JSON.stringify(payload)}`);

    showToast(`Successfully transferred ${amountNum.toFixed(2)} SOL to ${payload.recipient}!`, "success");
    setIsPaying(false);
    setPaymentStep(0);
    setShowPaymentModal(false);
  };

  // Typing status logic with debounce safety
  const typingTimeoutRef = useRef<any>(null);
  const isTypingRef = useRef<boolean>(false);

  const handleInputChange = () => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      setTypingStatus(true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      setTypingStatus(false);
    }, 3000);
  };

  const clearTypingStatusImmediately = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      setTypingStatus(false);
    }
  };

  useEffect(() => {
    setActiveMessagePopupId(null);
    return () => {
      clearTypingStatusImmediately();
    };
  }, [activeChatId]);
  
  // Mobile responsive helper
  const [viewChatOnMobile, setViewChatOnMobile] = useState(false);

  // Dynamic Tab state representing bottom navigation (mimics uploaded interface)
  const [activeTab, setActiveTab] = useState<"chats" | "friends" | "notifications" | "settings">("chats");

  const handleSelectTab = (tab: "chats" | "friends" | "notifications" | "settings") => {
    setActiveTab(tab);
    setViewChatOnMobile(false);
    
    if (tab === "settings") {
      if (userProfile) {
        setEditDisplayName(userProfile.displayName || "");
        setEditWalletAddress(userProfile.walletAddress || "");
        setEditBio(userProfile.bio || "");
        setEditGithubUrl(userProfile.githubUrl || "");
        setEditTwitterUrl(userProfile.twitterUrl || "");
        setEditMoodEmoji(userProfile.moodEmoji || "✨");
        if (userProfile.avatarUrl && !userProfile.avatarUrl.includes("dicebear")) {
          setCustomAvatarUrl(userProfile.avatarUrl);
          setAvatarType("custom");
        } else {
          setCustomAvatarUrl("");
          setAvatarType("bottts");
        }
      }
      setShowSettingsPage(true);
      setActiveChatId(null);
    } else {
      setShowSettingsPage(false);
    }
  };

  // Dynamic Non-blocking top corner Toast indicators
  const [toastMsg, setToastMsg] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  const showToast = (text: string, type: "success" | "error" | "info" = "success") => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMsg({ text, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 3500);
  };

  // Reference for message stream autolink scroll
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sendOnStopRef = useRef<boolean>(false);

  // "Stop & Send" sets sendOnStopRef and stops the recorder, but the recorder finishes
  // encoding the blob asynchronously (onstop -> setVoiceBlob). This effect watches for
  // that blob to actually arrive and fires the send once it does — without it, "Stop & Send"
  // silently did nothing beyond stopping the mic.
  useEffect(() => {
    if (voiceBlob && sendOnStopRef.current) {
      sendOnStopRef.current = false;
      handleSendVoiceMessage();
    }
  }, [voiceBlob]);

  const avatarUploadRef = useRef<HTMLInputElement>(null);
  const onboardAvatarUploadRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const base64DataUrl = await compressImage(file);
      setCustomAvatarUrl(base64DataUrl);
      setAvatarType("custom");
      showToast("Avatar image processed successfully!", "success");
    } catch (err: any) {
      console.error("Avatar compression failed:", err);
      showToast("Avatar upload failed: " + err.message, "error");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleOnboardAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOnboardIsUploading(true);
    try {
      const base64DataUrl = await compressImage(file);
      setOnboardCustomAvatarUrl(base64DataUrl);
      setOnboardAvatarType("custom");
      showToast("Onboarding avatar processed!", "success");
    } catch (err: any) {
      console.error("Onboard avatar compression failed:", err);
      showToast("Avatar upload failed: " + (err.message || err), "error");
    } finally {
      setOnboardIsUploading(false);
    }
  };

  // Initialize edit profile form onSettings click deterministically
  const handleOpenSettings = () => {
    if (userProfile) {
      setEditDisplayName(userProfile.displayName || "");
      setEditWalletAddress(userProfile.walletAddress || "");
      setEditBio(userProfile.bio || "");
      setEditMoodEmoji(userProfile.moodEmoji || "🚀");
      setEditGithubUrl(userProfile.githubUrl || "");
      setEditTwitterUrl(userProfile.twitterUrl || "");
      
      const avUrl = userProfile.avatarUrl || "";
      if (avUrl.includes("api.dicebear.com")) {
        setAvatarType("dicebear");
        const styleMatch = avUrl.match(/7\.x\/([^/]+)\/svg/);
        setAvatarStyle(styleMatch ? styleMatch[1] : "bottts");
        const seedMatch = avUrl.match(/seed=([^&]+)/);
        setAvatarSeed(seedMatch ? seedMatch[1] : "seed1");
        setCustomAvatarUrl("");
      } else {
        setAvatarType("custom");
        setCustomAvatarUrl(avUrl);
        setAvatarSeed("seed1");
        setAvatarStyle("bottts");
      }
    }
    setShowSettingsPage(true);
    setActiveChatId(null);
    setViewChatOnMobile(true);
    setActiveTab("settings");
  };

  // Autoscroll to bottom when messages list is altered or friend starts typing
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeChatMessages, isFriendTyping]);

  const playNotificationSound = () => {
    if (!notificationSounds || doNotDisturb) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      // Cute futuristic peer-to-peer digital alert
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.12); // A5

      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.22);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.22);
    } catch (err) {
      console.error("Failed to play synthesis sound:", err);
    }
  };

  // Play a short outgoing "sent" blip whenever the current user dispatches a message.
  // Deliberately a different timbre/pitch shape than the incoming alert above so the two are distinguishable by ear.
  const playSendSound = () => {
    if (!notificationSounds) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      // Quick upward "whoosh" — snappier and lower-pitched than the incoming chime
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(420, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(760, audioCtx.currentTime + 0.09);

      gainNode.gain.setValueAtTime(0.07, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
    } catch (err) {
      console.error("Failed to play send sound:", err);
    }
  };

  // Monitor incoming signals and alert peer if active friend dispatches a message
  const lastMsgAlertRef = useRef<string | null>(null);
  useEffect(() => {
    if (activeChatMessages.length > 0) {
      const lastMsg = activeChatMessages[activeChatMessages.length - 1];
      if (lastMsg.id !== lastMsgAlertRef.current) {
        lastMsgAlertRef.current = lastMsg.id;
        if (currentUser && lastMsg.senderId !== currentUser.uid) {
          playNotificationSound();
        }
      }
    } else {
      lastMsgAlertRef.current = null;
    }
  }, [activeChatMessages]);

  // Toggle active chat on mobile views
  const handleSelectFriendChat = (chatId: string) => {
    setShowSettingsPage(false);
    setActiveChatId(chatId);
    setViewChatOnMobile(true);
  };

  const handleBackToChats = () => {
    setViewChatOnMobile(false);
    setActiveChatId(null);
    setShowSettingsPage(false);
    setActiveTab("chats");
  };

  // Search execution
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchVal.trim()) return;

    setSearchLoading(true);
    setSearchResults([]);
    try {
      const results = await searchUsers(searchVal.trim());
      setSearchResults(results);
      if (results.length === 0) {
        setInviteStatus({});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSearchLoading(false);
    }
  };

  // Dispatch friend requests inside lookup results
  const handleSendInvite = async (receiverId: string) => {
    setInviteStatus(prev => ({ ...prev, [receiverId]: "sending" }));
    try {
      await sendFriendRequest(receiverId);
      setInviteStatus(prev => ({ ...prev, [receiverId]: "sent" }));
      setSearchVal("");
      setSearchResults([]);
    } catch (err) {
      console.error(err);
      setInviteStatus(prev => ({ ...prev, [receiverId]: "failed" }));
    }
  };

  // Save profile updates
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const finalAvatarUrl = customAvatarUrl || userProfile?.avatarUrl || "";

      await updateProfile({
        displayName: editDisplayName.trim(),
        avatarUrl: finalAvatarUrl,
        walletAddress: editWalletAddress ? editWalletAddress.trim() : undefined,
        bio: editBio.trim() ? editBio.trim() : undefined,
        moodEmoji: editMoodEmoji.trim() ? editMoodEmoji.trim() : undefined,
        githubUrl: editGithubUrl.trim() ? editGithubUrl.trim() : undefined,
        twitterUrl: editTwitterUrl.trim() ? editTwitterUrl.trim() : undefined,
        dndMode: doNotDisturb,
      });
      setShowSettingsPage(false);
      setShowProfileModal(false);
      showToast("Profile settings saved successfully!", "success");
    } catch (err: any) {
      console.error("Save profile failed:", err);
      showToast("Failed to save changes: " + (err.message || err), "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Message sending
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;

    // Editing an existing message instead of sending a new one
    if (editingMessage) {
      const editedTextSnapshot = msgText.trim();
      const messageIdBeingEdited = editingMessage.id;
      setMsgText("");
      setEditingMessage(null);
      try {
        await editMessage(messageIdBeingEdited, editedTextSnapshot);
      } catch (err) {
        console.error("Failed to edit message:", err);
        showToast("Failed to edit message.", "error");
      }
      return;
    }

    const snapshotText = msgText.trim();
    const replyPayload = replyingToMessage ? {
      id: replyingToMessage.id,
      senderUsername: replyingToMessage.senderUsername,
      text: replyingToMessage.text
    } : undefined;

    setMsgText(""); // Optimistic input flush
    setReplyingToMessage(null); // Clear reply preview
    clearTypingStatusImmediately();
    playSendSound();

    try {
      await sendMessage(snapshotText, undefined, replyPayload);
    } catch (err) {
      console.error("Failed to deliver message:", err);
      setMsgText(snapshotText); // Re-hook
      if (replyPayload) {
        setReplyingToMessage({
          id: replyPayload.id,
          senderUsername: replyPayload.senderUsername,
          text: replyPayload.text,
          senderId: "", // placeholder
          timestamp: null // placeholder
        });
      }
    }
  };

  // Image upload handling
  const handleImageAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const imageUrl = await uploadImage(file);
      await sendMessage("", imageUrl);
      playSendSound();
      showToast("Image attachment delivered successfully!", "success");
    } catch (err: any) {
      console.error("Image attachment sending failed:", err);
      showToast("Image upload failed: " + err.message, "error");
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Helper to resolve specific direct Chat ID
  const getChatIdForFriend = (friendId: string) => {
    return [currentUser?.uid, friendId].sort().join("_");
  };

  // Split Received vs Sent Pending requests
  const pendingReceived = friendRequests.filter(
    (r) => r.status === "pending" && r.receiverId === currentUser?.uid
  );
  const pendingSent = friendRequests.filter(
    (r) => r.status === "pending" && r.senderId === currentUser?.uid
  );

  // If the user profile is missing or needs onboarding completed, display custom onboarding setup form
  if (!userProfile || userProfile.onboardingCompleted === false) {
    const onboardPreviewUrl = onboardAvatarType === "custom" && onboardCustomAvatarUrl
      ? onboardCustomAvatarUrl
      : `https://api.dicebear.com/7.x/${onboardAvatarStyle}/svg?seed=${onboardAvatarSeed || "default"}`;

    return (
      <div className="min-h-screen w-full bg-[#0c0816] text-neutral-200 font-sans flex items-center justify-center relative p-4 flex-col overflow-y-auto" id="onboarding_container">
        {/* Ambient celestial background gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1f1035]/50 via-[#0c0816] to-[#0c0816] pointer-events-none z-0" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-[#ec7c9a]/10 via-transparent to-transparent pointer-events-none z-0" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.14] mix-blend-screen z-0">
          <img
            src="https://res.cloudinary.com/dzwbn3pvh/image/upload/v1783072499/image_1_1_3_zd9aey.png"
            alt="Cosmic space landscape"
            className="w-full h-full object-cover select-none scale-105 filter blur-[1px]"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Floating starry dust glow blobs */}
        <div className="absolute top-[10%] left-[20%] w-[350px] h-[350px] rounded-full bg-[#ec7c9a]/8 blur-[120px] pointer-events-none z-0" />
        <div className="absolute bottom-[15%] right-[25%] w-[400px] h-[400px] rounded-full bg-[#7a2df2]/8 blur-[140px] pointer-events-none z-0" />

        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-[#140b25]/60 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl shadow-[0_0_50px_rgba(236,124,154,0.12),inset_0_0_20px_rgba(255,255,255,0.02)] relative z-10 my-8"
        >
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ec7c9a] to-[#7a2df2] items-center justify-center shadow-[0_0_20px_rgba(236,124,154,0.4)] font-black text-white text-lg mb-3 animate-pulse">
              S
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white mb-2 font-sans">
              Initialize Your Account
            </h2>
            <p className="text-xs text-pink-200/60 leading-relaxed max-w-sm mx-auto">
              Since this is your first time signing in with Google, please set up your chat profile. You can update this information at any time.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleOnboardingSubmit} className="space-y-5">
            {onboardError && (
              <div className="p-3 bg-red-950/40 border border-red-900 rounded-xl text-red-400 text-xs font-medium text-left">
                ⚠️ {onboardError}
              </div>
            )}

            {/* Upgraded Avatar Section Builder */}
            <div className="bg-[#0f0720]/80 p-4 border border-white/5 rounded-2xl">
              <div className="flex items-center gap-4 mb-4">
                <div className="relative shrink-0">
                  <img
                    src={onboardPreviewUrl}
                    alt="Active Preview"
                    className="w-16 h-16 rounded-full bg-[#1c0d38] border-2 border-[#ec7c9a]/40 p-1 object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-1 -right-1 bg-[#1c0d38] p-1 rounded-full border border-white/10 text-[10px]" title="Vibe badge">
                    🌟
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-pink-300 font-bold uppercase tracking-wider block">
                    Choose Profile Picture
                  </span>
                  <p className="text-[10px] text-pink-200/40 leading-normal mt-0.5">
                    Choose a smart Dicebear seed-vector avatar or upload any customized PNG/JPG file.
                  </p>
                </div>
              </div>

              {/* Selection Tabs */}
              <div className="flex gap-1.5 p-1 bg-[#0f0720]/60 border border-white/5 rounded-xl mb-3">
                <button
                  type="button"
                  onClick={() => setOnboardAvatarType("dicebear")}
                  className={`flex-1 py-1 px-2.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                    onboardAvatarType === "dicebear"
                      ? "bg-[#ec7c9a]/20 text-[#ec7c9a] border border-[#ec7c9a]/30"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  🎲 Vector Art
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardAvatarType("custom")}
                  className={`flex-1 py-1 px-2.5 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center justify-center gap-1 ${
                    onboardAvatarType === "custom"
                      ? "bg-[#ec7c9a]/20 text-[#ec7c9a] border border-[#ec7c9a]/30"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  <Upload className="w-3 h-3" /> Photo Upload
                </button>
              </div>

              {/* Conditionally reveal input styles */}
              {onboardAvatarType === "dicebear" ? (
                <div className="space-y-3">
                  {/* Style sub pill buttons */}
                  <div className="flex flex-wrap gap-1">
                    {["bottts", "adventurer", "pixel-art", "lorelei", "shapes"].map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setOnboardAvatarStyle(style)}
                        className={`text-[9px] px-2 py-0.5 rounded-md font-medium border capitalize ${
                          onboardAvatarStyle === style
                            ? "bg-[#ec7c9a] border-[#ec7c9a] text-white font-bold"
                            : "bg-[#180e2d] border-white/5 text-pink-300/60 hover:text-white"
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required={onboardAvatarType === "dicebear"}
                      value={onboardAvatarSeed}
                      onChange={(e) => setOnboardAvatarSeed(e.target.value)}
                      placeholder="seed text..."
                      className="flex-1 bg-[#140b25]/80 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-pink-200 focus:outline-none focus:border-[#ec7c9a]/50 transition-all text-center"
                    />
                    <button
                      type="button"
                      title="Roll dynamic vector"
                      onClick={() => setOnboardAvatarSeed(Math.random().toString(36).substring(7))}
                      className="p-1.5 bg-[#140b25]/80 hover:bg-[#ec7c9a]/10 rounded-lg text-pink-300 border border-white/10 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    ref={onboardAvatarUploadRef}
                    onChange={handleOnboardAvatarUpload}
                    className="hidden"
                  />
                  {onboardCustomAvatarUrl ? (
                    <div className="flex items-center justify-between gap-2 p-2 bg-[#140b25]/60 border border-white/10 rounded-xl">
                      <span className="text-[10px] text-pink-300 font-medium truncate flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-pink-300 shrink-0" /> Image uploaded successfully
                      </span>
                      <button
                        type="button"
                        onClick={() => onboardAvatarUploadRef.current?.click()}
                        className="text-[9px] text-[#ec7c9a] underline shrink-0 hover:text-white"
                      >
                        Change photo
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onboardAvatarUploadRef.current?.click()}
                      disabled={onboardIsUploading}
                      className="w-full bg-[#140b25]/80 border border-dashed border-[#ec7c9a]/30 hover:border-[#ec7c9a]/60 transition-all p-3 rounded-xl text-pink-300/80 text-[11px] font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {onboardIsUploading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-pink-300" />
                          Processing image...
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4 text-pink-400" />
                          Upload picture from computer
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Username claim block */}
            <div>
              <label className="block text-pink-300/80 text-[10px] font-bold uppercase tracking-wider mb-1 px-1">
                Claim Unique Username
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-pink-300/50 font-mono text-xs">@</span>
                <input
                  type="text"
                  required
                  value={onboardUsername}
                  onChange={(e) => setOnboardUsername(e.target.value)}
                  placeholder="choose_username"
                  className="w-full bg-[#130728]/80 border border-white/10 focus:border-[#ec7c9a]/50 focus:ring-1 focus:ring-[#ec7c9a]/30 rounded-xl pl-8 pr-4 py-2.5 text-xs text-neutral-200 placeholder-pink-300/20 focus:outline-none font-mono"
                />
              </div>
              <p className="text-[10px] text-pink-300/40 mt-1 px-1">
                * Only lower-case alphabets, numbers, and underscores are allowed.
              </p>
            </div>

            {/* Display Name block */}
            <div>
              <label className="block text-pink-300/80 text-[10px] font-bold uppercase tracking-wider mb-1 px-1">
                Visual Nickname
              </label>
              <input
                type="text"
                required
                value={onboardDisplayName}
                onChange={(e) => setOnboardDisplayName(e.target.value)}
                placeholder="e.g. Satoshi Nakamoto"
                className="w-full bg-[#130728]/80 border border-white/10 focus:border-[#ec7c9a]/50 focus:ring-1 focus:ring-[#ec7c9a]/30 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:outline-none"
              />
            </div>

            {/* Optional Wallet address block */}
            <div>
              <div className="flex items-center justify-between mb-1 px-1">
                <label className="block text-pink-300/80 text-[10px] font-bold uppercase tracking-wider leading-none">
                  Solana or Ethereum Wallet
                </label>
                <span className="bg-[#ec7c9a]/10 border border-[#ec7c9a]/20 text-[9px] text-pink-300 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">OPTIONAL</span>
              </div>
              <div className="relative">
                <Wallet className="absolute left-3.5 top-3 w-4 h-4 text-pink-400" />
                <input
                  type="text"
                  value={onboardWallet}
                  onChange={(e) => setOnboardWallet(e.target.value)}
                  placeholder="0x... or crypto wallet pubkey"
                  className="w-full bg-[#130728]/80 border border-white/10 focus:border-[#ec7c9a]/50 focus:ring-1 focus:ring-[#ec7c9a]/30 rounded-xl pl-10 pr-4 py-2.5 text-xs text-neutral-200 placeholder-pink-300/20 focus:outline-none font-mono"
                />
              </div>
            </div>

            {/* Submit onboarding and logout option */}
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="submit"
                disabled={onboardLoading}
                className="w-full bg-gradient-to-r from-[#ec7c9a] to-[#d66281] text-white hover:opacity-95 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(236,124,154,0.3)] hover:scale-[1.01] transition-all duration-200 border-0"
              >
                {onboardLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    Complete Setup & Enter Chats
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={logout}
                className="w-full bg-transparent border border-[#ec7c9a]/20 hover:border-red-500/60 text-pink-300 hover:text-red-400 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out / Disconnect
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0c0816] text-neutral-200 font-sans flex relative overflow-hidden select-none animate-fadeIn" id="main_dashboard_layout">
      {/* Background Cosmic Starscape */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1f1035]/40 via-[#0c0816] to-[#0c0816] pointer-events-none z-0" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-[#ec7c9a]/10 via-transparent to-[#833ab4]/10 pointer-events-none z-0" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.12] mix-blend-screen z-0">
        <img
          src="https://res.cloudinary.com/dzwbn3pvh/image/upload/v1783072499/image_1_1_3_zd9aey.png"
          alt="Cosmic space landscape"
          className="w-full h-full object-cover select-none scale-105 filter blur-[0.5px]"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Dynamic Purple/Pink Glowing Blur Blobs */}
      <div className="absolute top-[20%] left-[30%] w-[500px] h-[500px] rounded-full bg-[#ec7c9a]/6 blur-[160px] pointer-events-none z-0" />
      <div className="absolute bottom-[20%] right-[10%] w-[450px] h-[450px] rounded-full bg-[#833ab4]/6 blur-[160px] pointer-events-none z-0" />

      {/* FLOATING BANNER OR TOAST CONTAINER ACCESSED THROUGH THE DOM ENGINE */}
      
      {/* SIDEBAR WRAPPER: Responsive view management on mobile */}
      <div
        className={`bg-[#0f091c]/75 border-r border-white/5 flex flex-col h-screen shrink-0 relative backdrop-blur-xl z-10 transition-[width,opacity,margin] duration-300 ease-in-out overflow-hidden ${
          showSettingsPage
            ? "w-0 opacity-0 -ml-2 pointer-events-none"
            : `w-full md:w-96 opacity-100 ml-0 ${viewChatOnMobile ? "hidden md:flex" : "flex"}`
        }`}
        id="sidebar_pane"
      >

        {/* CURRENT USER PROFILE CARD */}
        {userProfile && (
          <div className="px-5 py-4 bg-[#170e2b]/55 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="relative">
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full bg-[#1c0d38] border border-[#ec7c9a]/30 object-cover"
                />
                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border border-[#0c0816] ${
                  userProfile.status === "online" ? "bg-emerald-500 animate-pulse" : "bg-neutral-600"
                }`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-pink-100 truncate leading-snug">
                  {userProfile.displayName}
                </p>
                <p 
                  onClick={() => {
                    navigator.clipboard.writeText(`@${userProfile.username}`);
                    showToast(`Copied username @${userProfile.username}`, "success");
                  }}
                  className="text-[11px] text-pink-300/60 hover:text-pink-100 hover:underline mt-1 truncate font-mono cursor-pointer transition-all"
                  title="Click to copy username"
                >
                  @{userProfile.username}
                </p>
              </div>
            </div>

            {userProfile.walletAddress ? (
              <span 
                onClick={() => {
                  navigator.clipboard.writeText(userProfile.walletAddress);
                  showToast("Copied wallet address to clipboard!", "success");
                }}
                className="text-[10px] font-mono select-all bg-[#ec7c9a]/10 hover:bg-[#ec7c9a]/20 border border-[#ec7c9a]/20 text-pink-300 px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all"
                title="Click to copy full wallet address"
              >
                <Wallet className="w-3 h-3 text-[#ec7c9a]" />
                {`${userProfile.walletAddress.substring(0, 5)}...${userProfile.walletAddress.substring(
                  userProfile.walletAddress.length - 3
                )}`}
              </span>
            ) : (
              <span className="text-[10px] font-mono text-pink-300/40 bg-[#ec7c9a]/5 px-2.5 py-1 rounded border border-white/5">
                No Wallet Linked
              </span>
            )}
          </div>
        )}

        {/* SIDEBAR SCROLL CONTENT */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          <AnimatePresence mode="wait">
          {/* CASE 1: Chats Tab (View Conversation List) */}
          {activeTab === "chats" && (
            <motion.div
              key="sidebar_chats_pane"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider">
                    Conversations list ({friends.length})
                  </h4>
                </div>

                {friends.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-neutral-800 rounded-2xl bg-neutral-900/10">
                    <MessageSquare className="w-6 h-6 text-neutral-700 mx-auto mb-2" />
                    <p className="text-xs text-neutral-500 font-medium">
                      No conversations active
                    </p>
                    <p className="text-[10px] text-neutral-600 mt-1 leading-normal">
                      Tap the Friends search tab below to meet other users or exact matches.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {[...friends]
                      .sort((a, b) => {
                        const aTime = new Date(
                          chatSessions[getChatIdForFriend(a.uid)]?.lastMessageAt || 0
                        ).getTime();
                        const bTime = new Date(
                          chatSessions[getChatIdForFriend(b.uid)]?.lastMessageAt || 0
                        ).getTime();
                        return bTime - aTime;
                      })
                      .map((friend) => {
                      const chatId = getChatIdForFriend(friend.uid);
                      const isActive = activeChatId === chatId;
                      
                      return (
                        <button
                          key={friend.uid}
                          onClick={() => handleSelectFriendChat(chatId)}
                          id={`chat_friend_${friend.uid}`}
                          className={`w-full p-2.5 rounded-xl flex items-center justify-between hover:bg-[#ec7c9a]/10 transition-all text-left duration-200 cursor-pointer border ${
                            isActive
                              ? "bg-[#ec7c9a]/15 border-white/10 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_4px_20px_rgba(236,124,154,0.15)] border-l-4 border-l-[#ec7c9a] pl-2"
                              : "bg-[#140b25]/40 border-transparent text-neutral-400 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Avatar & status layout */}
                            <div className="relative shrink-0">
                              <img
                                src={friend.avatarUrl}
                                alt={friend.displayName}
                                referrerPolicy="no-referrer"
                                className={`w-9.5 h-9.5 rounded-full bg-[#1c0d38] border object-cover transition-all duration-300 ${
                                  isActive ? "border-[#ec7c9a] shadow-[0_0_10px_rgba(236,124,154,0.4)] scale-105" : "border-white/10"
                                }`}
                              />
                              <span
                                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-[#0c0816] ${
                                  friend.status === "online"
                                    ? "bg-emerald-500 animate-pulse shadow-[0_0_4px_rgba(16,185,129,0.5)]"
                                    : "bg-neutral-600"
                                }`}
                              />
                            </div>

                            <div className="min-w-0 pr-1">
                              <p className="text-xs font-bold text-neutral-200 truncate leading-none group-hover:text-white">
                                {friend.displayName}
                              </p>
                              <p className="text-[9px] font-mono mt-1 uppercase tracking-wider leading-relaxed flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${friend.status === "online" ? "bg-emerald-500" : "bg-neutral-600"}`} />
                                <span className={friend.status === "online" ? "text-emerald-500/80 font-medium" : "text-neutral-500"}>
                                  {friend.status === "online" ? "Online" : "Offline"}
                                </span>
                              </p>
                            </div>
                          </div>

                          <ChevronRight className={`w-3.5 h-3.5 text-neutral-600 shrink-0 transition-transform ${isActive ? "text-white translate-x-0.5" : "group-hover:text-neutral-300"}`} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* CASE 2: Friends Tab (Users search & pending Requests) */}
          {activeTab === "friends" && (
            <motion.div
              key="sidebar_friends_pane"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-4"
            >
              {/* Search Bar */}
              <div className="space-y-2">
                <form onSubmit={handleSearch} className="relative">
                  <input
                    type="text"
                    value={searchVal}
                    onChange={(e) => setSearchVal(e.target.value)}
                    placeholder="Search by username or wallet address..."
                    className="w-full bg-[#130728]/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-neutral-200 placeholder-pink-300/20 focus:outline-none focus:border-[#ec7c9a]/50 focus:ring-1 focus:ring-[#ec7c9a]/30 transition-all font-sans"
                  />
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-pink-300/50" />
                  {searchVal && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchVal("");
                        setSearchResults([]);
                      }}
                      className="absolute right-3 top-2.5 text-neutral-500 hover:text-white p-0.5 rounded"
                    >
                      <X className="w-3.5 h-3.5 font-bold" />
                    </button>
                  )}
                </form>

                {/* SEARCH RESULTS FEED */}
                <AnimatePresence>
                  {searchResults.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="bg-[#140b25]/90 border border-white/5 rounded-xl p-3 divide-y divide-white/5 space-y-2 shadow-[0_0_20px_rgba(236,124,154,0.05)]"
                    >
                      <p className="text-[10px] text-[#ec7c9a] uppercase tracking-wider font-bold mb-1">
                        Users Found
                      </p>
                      {searchResults.map((user) => {
                        const isFriend = friends.some((f) => f.uid === user.uid);
                        const isSentPending = pendingSent.some((r) => r.receiverId === user.uid);
                        const isReceivedPending = pendingReceived.some((r) => r.senderId === user.uid);
                        const statusOfInvite = inviteStatus[user.uid];

                        return (
                          <div key={user.uid} className="pt-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <img
                                src={user.avatarUrl}
                                alt={user.displayName}
                                referrerPolicy="no-referrer"
                                className="w-7.5 h-7.5 rounded-full bg-neutral-900 border border-neutral-800"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-neutral-200 truncate pr-2">
                                  {user.displayName}
                                </p>
                                <p className="text-[9px] text-neutral-500 truncate font-mono">
                                  @{user.username}
                                </p>
                              </div>
                            </div>

                            {isFriend ? (
                              <button
                                onClick={() => handleSelectFriendChat(getChatIdForFriend(user.uid))}
                                className="bg-neutral-900 border border-neutral-850 hover:border-neutral-500 text-neutral-300 font-bold px-2 py-1 rounded-lg text-[10px]"
                              >
                                Chat
                              </button>
                            ) : isSentPending ? (
                              <span className="text-[9px] text-neutral-500 font-semibold bg-neutral-900 border border-neutral-850 px-2 py-1 rounded">
                                Sent
                              </span>
                            ) : isReceivedPending ? (
                              <button
                                onClick={async () => {
                                  const req = pendingReceived.find(r => r.senderId === user.uid);
                                  if (req) await acceptFriendRequest(req.id);
                                }}
                                className="bg-neutral-200 hover:opacity-90 text-neutral-950 font-bold px-2.5 py-1 rounded-lg text-[10px]"
                              >
                                Accept
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSendInvite(user.uid)}
                                disabled={statusOfInvite === "sending"}
                                className="bg-neutral-900 border border-neutral-800 hover:border-neutral-400 text-neutral-300 hover:text-white font-semibold px-2 py-1.5 rounded-lg text-[10px] flex items-center gap-1"
                              >
                                {statusOfInvite === "sending" ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : statusOfInvite === "sent" ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <>
                                    <UserPlus className="w-3 h-3" />
                                    Add
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </motion.div>
                  )}

                  {searchVal.trim() && searchResults.length === 0 && !searchLoading && (
                    <div className="p-3 text-center bg-neutral-950/20 border border-neutral-900 rounded-xl">
                      <p className="text-[10px] text-neutral-500 italic">No user exact matches found</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {/* Received Friends Requests */}
              {pendingReceived.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider pl-1 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-neutral-400" />
                    Incoming Invites ({pendingReceived.length})
                  </h4>

                  <div className="space-y-1.5">
                    {pendingReceived.map((req) => (
                      <motion.div
                        key={req.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="p-2.5 bg-neutral-950 border border-neutral-850 rounded-xl flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={`https://api.dicebear.com/7.x/bottts/svg?seed=${req.senderId}`}
                            alt={req.senderUsername}
                            className="w-7.5 h-7.5 rounded-full bg-neutral-900"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-neutral-200 truncate">
                              @{req.senderUsername}
                            </p>
                            <p className="text-[9px] text-neutral-500 font-medium">Inviting you</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => acceptFriendRequest(req.id)}
                            className="p-1 rounded bg-neutral-900 border border-neutral-800 hover:border-neutral-500 text-emerald-400 cursor-pointer"
                            title="Accept Request"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => declineFriendRequest(req.id)}
                            className="p-1 rounded bg-neutral-900 border border-neutral-800 hover:border-red-900 text-red-400 cursor-pointer"
                            title="Decline Request"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Complete Active Friend Connections list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                    My Contacts ({friends.length})
                  </h4>
                </div>

                {friends.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-neutral-850 rounded-2xl">
                    <UserPlus className="w-6 h-6 text-neutral-700 mx-auto mb-2" />
                    <p className="text-xs text-neutral-500 font-medium leading-normal">
                      No contacts found
                    </p>
                    <p className="text-[9px] text-neutral-600 mt-1 max-w-[200px] mx-auto leading-normal">
                      Start looking up valid peer usernames above to initiate secure transactions.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {[...friends]
                      .sort((a, b) => {
                        const aOnline = a.status === "online" ? 1 : 0;
                        const bOnline = b.status === "online" ? 1 : 0;
                        return bOnline - aOnline;
                      })
                      .map((friend) => (
                      <div
                        key={friend.uid}
                        className="p-2 bg-neutral-950/40 border border-neutral-900/60 rounded-xl flex items-center justify-between hover:bg-neutral-900/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative">
                            <img
                              src={friend.avatarUrl}
                              alt={friend.displayName}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full bg-neutral-950 border border-neutral-800 object-cover"
                            />
                            <span
                              className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-neutral-900 ${
                                friend.status === "online" ? "bg-emerald-500" : "bg-neutral-600"
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-neutral-200 truncate">
                              {friend.displayName}
                            </p>
                            <p className="text-[9px] text-neutral-500 font-mono">
                              @{friend.username}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleSelectFriendChat(getChatIdForFriend(friend.uid))}
                          className="bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white font-bold text-[10px] px-3 py-1.5 rounded-lg border border-neutral-850 cursor-pointer"
                        >
                          Chat
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* CASE 3: Notifications Tab (Inbox / Log History) */}
          {activeTab === "notifications" && (
            <motion.div
              key="sidebar_notifications_pane"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between px-1">
                <h4 className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                  Notification Feed ({appNotifications.length})
                </h4>
                {appNotifications.length > 0 && (
                  <button
                    onClick={() => {
                      appNotifications.forEach((n) => dismissNotification(n.id));
                      showToast("Notification inbox cleared!", "info");
                    }}
                    className="text-[9px] font-bold text-neutral-400 hover:text-white uppercase tracking-wider cursor-pointer bg-neutral-950 hover:bg-neutral-900 px-2 py-1 rounded border border-neutral-850 transition"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {appNotifications.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-neutral-850 rounded-2xl bg-neutral-950/10">
                  <div className="w-10 h-10 rounded-full bg-neutral-950 border border-neutral-900/60 flex items-center justify-center mx-auto mb-3">
                    <Bell className="w-4 h-4 text-neutral-600" />
                  </div>
                  <p className="text-xs text-neutral-400 font-extrabold flex items-center justify-center gap-1">All caught up!</p>
                  <p className="text-[10px] text-neutral-600 mt-1 leading-normal max-w-[200px] mx-auto">
                    No new activities, chat requests, or wallet verifications at this moment.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {appNotifications.map((noti) => (
                    <div
                      key={noti.id}
                      onClick={() => {
                        if (noti.type === "message" && noti.chatId) {
                          handleSelectFriendChat(noti.chatId);
                        } else {
                          setActiveTab("friends");
                        }
                        dismissNotification(noti.id);
                      }}
                      className="p-3 bg-neutral-950 hover:bg-neutral-900 border border-neutral-850 hover:border-neutral-750/80 rounded-xl cursor-pointer transition text-left relative overflow-hidden"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="shrink-0 mt-0.5">
                          {noti.senderAvatar ? (
                            <img
                              src={noti.senderAvatar}
                              alt="Avatar"
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover border border-neutral-800"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center">
                              <Bell className="w-3.5 h-3.5 text-neutral-400" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-neutral-200 truncate">
                            {noti.title}
                          </p>
                          <p className="text-[10px] text-neutral-400 mt-0.5 leading-normal">
                            {noti.body}
                          </p>
                          <span className="text-[8px] text-neutral-600 font-mono block mt-1 uppercase tracking-wider">
                            {noti.type === "message" ? "Direct Message" : "Peer Request"} • Tap to View
                          </span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dismissNotification(noti.id);
                          }}
                          className="text-neutral-600 hover:text-neutral-400 p-0.5 rounded cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
          </AnimatePresence>

        </div>

        {/* Persistent High-Fidelity Bottom Navigation Bar (matches uploaded image layout) */}
        <div className="bg-[#0f091c] border-t border-white/5 px-6 py-2 flex items-center justify-between shrink-0 h-16 shadow-[0_-8px_35px_rgba(0,0,0,0.6)] z-10" id="bottom_navbar_tabs">
          <div className="grid grid-cols-4 w-full h-full my-auto items-center">
            {/* Chats Tab Button */}
            <button
              onClick={() => handleSelectTab("chats")}
              className="flex flex-col items-center justify-center relative justify-self-center cursor-pointer group h-full w-12"
              title="Inbox Conversations"
            >
              <div className="relative p-1.5 rounded-xl transition-all duration-200">
                <MessageCircle
                  className={`w-6 h-6 transition-all duration-200 group-hover:scale-110 ${
                    activeTab === "chats"
                      ? "text-[#ec7c9a] fill-[#ec7c9a]/10 drop-shadow-[0_0_12px_rgba(236,124,154,0.8)] scale-110"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                />
                {activeTab === "chats" && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-[3px] bg-[#ec7c9a] rounded-full shadow-[0_0_8px_rgba(236,124,154,0.8)] animate-pulse" />
                )}
              </div>
            </button>

            {/* Friends Tab Button - distinctive chip style with red badge alert */}
            <button
              onClick={() => handleSelectTab("friends")}
              className="flex flex-col items-center justify-center relative justify-self-center cursor-pointer group h-full w-12"
              title="Invite Friends"
            >
              <div
                className={`relative p-1.5 rounded-full transition-all duration-200 border ${
                  activeTab === "friends"
                    ? "bg-gradient-to-tr from-[#9b6bff]/25 to-[#ec7c9a]/25 border-[#ec7c9a]/50 shadow-[0_0_14px_rgba(236,124,154,0.35)]"
                    : "bg-white/[0.03] border-white/10 group-hover:border-white/20 group-hover:bg-white/[0.06]"
                }`}
              >
                <UserPlus
                  className={`w-5 h-5 transition-all duration-200 group-hover:scale-110 ${
                    activeTab === "friends"
                      ? "text-[#ec7c9a] drop-shadow-[0_0_10px_rgba(236,124,154,0.8)] scale-110"
                      : "text-neutral-500 group-hover:text-neutral-300"
                  }`}
                />
                {pendingReceived.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 border border-[#0f091c] rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                )}
              </div>
              {activeTab === "friends" && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-[3px] bg-[#ec7c9a] rounded-full shadow-[0_0_8px_rgba(236,124,154,0.8)] animate-pulse" />
              )}
            </button>

            {/* Notifications Tab Button with red alert indicator */}
            <button
              onClick={() => handleSelectTab("notifications")}
              className="flex flex-col items-center justify-center relative justify-self-center cursor-pointer group h-full w-12"
              title="System Notifications"
            >
              <div className="relative p-1.5 rounded-xl transition-all duration-200">
                <Bell
                  className={`w-6 h-6 transition-all duration-200 group-hover:scale-110 ${
                    activeTab === "notifications"
                      ? "text-[#ec7c9a] fill-[#ec7c9a]/10 drop-shadow-[0_0_12px_rgba(236,124,154,0.8)] scale-110"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                />
                {appNotifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border border-[#0f091c] rounded-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                )}
                {activeTab === "notifications" && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-[3px] bg-[#ec7c9a] rounded-full shadow-[0_0_8px_rgba(236,124,154,0.8)] animate-pulse" />
                )}
              </div>
            </button>

            {/* Settings/Menu Tab Button */}
            <button
              onClick={() => handleSelectTab("settings")}
              className="flex flex-col items-center justify-center relative justify-self-center cursor-pointer group h-full w-12"
              title="Profile Setup"
            >
              <div className="relative p-1.5 rounded-xl transition-all duration-200">
                <Settings
                  className={`w-6 h-6 transition-all duration-200 group-hover:scale-110 ${
                    activeTab === "settings"
                      ? "text-[#ec7c9a] drop-shadow-[0_0_12px_rgba(236,124,154,0.8)] scale-110"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                />
                {(!userProfile?.walletAddress || !userProfile?.bio) && (
                  <span className="absolute top-1 right-1.5 w-2.5 h-2.5 bg-red-500 border border-[#0f091c] rounded-full shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse" />
                )}
                {activeTab === "settings" && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-[3px] bg-[#ec7c9a] rounded-full shadow-[0_0_8px_rgba(236,124,154,0.8)] animate-pulse" />
                )}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* DETAILED ACTIVE CHAT PANEL (Right portion) */}
      <div
        className={`flex-1 flex flex-col h-screen overflow-hidden bg-[#0c0816]/90 backdrop-blur-md relative ${
          !viewChatOnMobile ? "hidden md:flex" : "flex"
        }`}
        id="active_chat_viewport"
      >
        <AnimatePresence mode="wait">
          {showSettingsPage ? (
            <motion.div
              key="settings_viewport_pane"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex-1 flex flex-col h-full bg-[#0c0816]/70 overflow-hidden"
            >
              {/* Settings Page Header */}
              <div className="p-4 sm:px-6 bg-[#140b25]/95 backdrop-blur-md border-b border-white/5 flex items-center justify-between z-10 shrink-0 select-none">
                <div className="flex items-center gap-3 w-full">
                  {/* Back button */}
                  <button
                    onClick={handleBackToChats}
                    className="p-2 rounded-xl bg-[#1c1033] border border-white/10 text-pink-200 hover:text-white transition-all hover:border-[#ec7c9a]/50 hover:bg-[#281847] cursor-pointer flex items-center justify-center mr-1"
                    title="Back to Conversations"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-black text-white uppercase tracking-widest font-mono flex items-center gap-2">
                      <Settings className="w-4 h-4 text-[#ec7c9a] drop-shadow-[0_0_8px_rgba(236,124,154,0.6)]" />
                      Settings
                    </h2>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-zinc-500 font-mono truncate">
                        @{userProfile?.username || "user"}
                      </span>
                      <span className="text-[10px] text-neutral-700">•</span>
                      <span className="text-[10px] text-neutral-400 font-sans font-medium">
                        Node Identity Configuration
                      </span>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-2 font-mono text-[9px] bg-[#1d103b] border border-[#ec7c9a]/20 px-3 py-1.5 rounded-xl text-pink-300 shadow-inner">
                  <Shield className="w-3.5 h-3.5 text-pink-400" />
                  EC-384 ENCRYPTION
                </div>
              </div>

              {/* Settings Page Body Form in 3-pane compact grid */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scrollbar pb-16">
                <div className="max-w-7xl mx-auto">
                  <form onSubmit={handleSaveProfile} className="space-y-5">
                    
                    {/* Bento Layout Grid: 3-columns for no scrolling on desktop */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                      
                      {/* Column 1: Passport Preview & Security Compliance Info */}
                      <div className="space-y-5">
                        {/* 1. Futuristic Peer Passport Preview */}
                        <div className="bg-gradient-to-b from-[#160c2b] via-[#0e071e] to-[#160c2b] border border-white/10 rounded-[2rem] p-5 shadow-2xl relative overflow-hidden group select-none">
                          {/* Geometric glowing accents */}
                          <div className="absolute top-0 right-0 w-32 h-32 bg-[#ec7c9a]/5 rounded-full blur-3xl pointer-events-none group-hover:bg-[#ec7c9a]/10 transition-colors duration-500" />
                          <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-[#7a2df2]/5 rounded-full blur-2xl pointer-events-none" />
                          
                          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                            <span className="text-[9px] font-mono tracking-widest text-pink-300 uppercase font-black">
                              SENDXXX Passport Preview
                            </span>
                            <span className="text-[8px] font-mono text-emerald-400 uppercase bg-emerald-950/30 border border-emerald-900/35 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <span className="inline-block w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                              Synced
                            </span>
                          </div>

                          {/* Dynamic Passport Card Contents */}
                          <div className="space-y-4">
                            <div className="flex items-start gap-4">
                              <div className="relative shrink-0">
                                <img
                                  src={customAvatarUrl || userProfile?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser?.uid}`}
                                  alt="Identity Avatar"
                                  referrerPolicy="no-referrer"
                                  className="w-14 h-14 rounded-full bg-neutral-950 border-2 border-neutral-800 p-0.5 object-cover shadow-2xl group-hover:scale-[1.03] transition duration-300"
                                />
                                <div className="absolute -bottom-1 -right-1 bg-neutral-950 border border-neutral-800 w-5 h-5 flex items-center justify-center rounded-full text-emerald-400 text-[10px] shadow" title="Verified Node">
                                  ✓
                                </div>
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-black text-neutral-100 truncate flex items-center gap-1.5">
                                  {editDisplayName || userProfile?.displayName || "Anonymous Peer"}
                                </h3>
                                <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
                                  @{userProfile?.username || "unknown_node"}
                                </p>
                                <p className="text-[9px] text-zinc-500 mt-1.5 truncate bg-neutral-950 py-1 px-2 rounded-lg border border-neutral-900 font-mono">
                                  ID: {currentUser?.uid?.substring(0, 14) || "none"}...
                                </p>
                              </div>
                            </div>

                            <div className="pt-1">
                              <span className="text-[8px] uppercase font-mono tracking-wider text-neutral-500 font-bold block mb-1">
                                Node Status Quote:
                              </span>
                              <div className="bg-neutral-950/80 border border-neutral-900/80 rounded-xl p-2.5 text-[11px] text-neutral-300 italic min-h-[44px] flex items-center leading-relaxed">
                                {editBio ? `"${editBio}"` : '"No verification quote configured."'}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[9px] text-neutral-400">
                              <div className="p-2 bg-neutral-950 rounded-lg border border-neutral-900">
                                <span className="text-[7px] uppercase tracking-wider text-neutral-600 font-bold block">
                                  EVM Wallet Linked
                                </span>
                                <span className="truncate block mt-0.5 text-neutral-300 font-mono text-[8px]">
                                  {editWalletAddress ? editWalletAddress : "None configured"}
                                </span>
                              </div>
                              <div className="p-2 bg-neutral-950 rounded-lg border border-neutral-900">
                                <span className="text-[7px] uppercase tracking-wider text-neutral-600 font-bold block">
                                  Cyber Nodes
                                </span>
                                <span className="truncate block mt-0.5 text-neutral-300 font-mono text-[8px]">
                                  {editGithubUrl ? `Github & X` : "None linked"}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. Security Compliance Note */}
                        <div className="bg-neutral-950/70 border border-neutral-900 p-4 rounded-xl text-[10px] text-neutral-500 leading-relaxed font-sans space-y-2">
                          <p className="font-bold text-neutral-350 flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5 text-neutral-400" /> Secure Communications Guide
                          </p>
                          <p>
                            We enforce cryptographically signed headers on all peer p2p dispatches. Changing your identity profile parameters updates other decentralized peers immediately.
                          </p>
                        </div>

                        {/* 3. Mica Voice Alerts */}
                        <div className="bg-[#140b25]/60 border border-white/10 p-4.5 rounded-[2rem] space-y-3.5 shadow-[0_0_30px_rgba(236,124,154,0.03)]">
                          <div className="border-b border-white/5 pb-2 flex items-center justify-between">
                            <div>
                              <h3 className="text-xs font-black text-pink-100 hover:text-white uppercase tracking-widest font-mono">
                                Mica Voice Alerts
                              </h3>
                              <p className="text-[9px] text-neutral-500 mt-0.5 leading-relaxed">
                                Configure her periodic spoken check-ins.
                              </p>
                            </div>
                            <Volume2 className="w-3.5 h-3.5 text-pink-300" />
                          </div>

                          <div className="space-y-2.5">
                            {/* Mica Character Toggle — hides her entirely, keeping the right side clear */}
                            <div className="bg-neutral-950/50 border border-white/5 rounded-xl p-3 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-neutral-200">Mica Character</p>
                                <p className="text-[9px] text-neutral-500">Show or fully hide her from the screen</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = !micaWidgetEnabled;
                                  setMicaWidgetEnabled(nextVal);
                                  localStorage.setItem("mica_widget_enabled", String(nextVal));
                                  window.dispatchEvent(new Event("mica-widget-settings-changed"));
                                  showToast(`Mica character ${nextVal ? "shown" : "hidden"}`, "info");
                                }}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  micaWidgetEnabled ? "bg-white" : "bg-neutral-800"
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-neutral-950 shadow ring-0 transition duration-200 ease-in-out ${
                                    micaWidgetEnabled ? "translate-x-4" : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>

                            {/* Mica Voice Toggle */}
                            <div className={`bg-neutral-950/50 border border-white/5 rounded-xl p-3 flex items-center justify-between transition-opacity duration-150 ${micaWidgetEnabled ? "" : "opacity-40 pointer-events-none"}`}>
                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-neutral-200">Mica Voice</p>
                                <p className="text-[9px] text-neutral-500">Let her speak check-in lines aloud</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = !micaVoiceEnabled;
                                  setMicaVoiceEnabled(nextVal);
                                  localStorage.setItem("mica_voice_enabled", String(nextVal));
                                  window.dispatchEvent(new Event("mica-voice-settings-changed"));
                                  showToast(`Mica voice ${nextVal ? "enabled" : "disabled"}`, "info");
                                }}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  micaVoiceEnabled ? "bg-white" : "bg-neutral-800"
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-neutral-950 shadow ring-0 transition duration-200 ease-in-out ${
                                    micaVoiceEnabled ? "translate-x-4" : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>

                            {/* Check-in Interval */}
                            <div className={`bg-neutral-950/50 border border-white/5 rounded-xl p-3 transition-opacity duration-150 ${micaVoiceEnabled && micaWidgetEnabled ? "" : "opacity-40 pointer-events-none"}`}>
                              <label className="block text-neutral-400 text-[9px] font-extrabold uppercase tracking-widest mb-1.5">
                                Check-in Interval
                              </label>
                              <div className="grid grid-cols-4 gap-1">
                                {[
                                  { label: "15s", ms: "15000" },
                                  { label: "30s", ms: "30000" },
                                  { label: "1m", ms: "60000" },
                                  { label: "5m", ms: "300000" },
                                ].map((opt) => (
                                  <button
                                    key={opt.ms}
                                    type="button"
                                    onClick={() => {
                                      setMicaVoiceIntervalMs(opt.ms);
                                      localStorage.setItem("mica_voice_interval_ms", opt.ms);
                                      window.dispatchEvent(new Event("mica-voice-settings-changed"));
                                      showToast(`Mica will check in every ${opt.label}`, "success");
                                    }}
                                    className={`py-1 rounded-md text-[8px] font-bold font-mono border transition-all duration-150 cursor-pointer text-center ${
                                      micaVoiceIntervalMs === opt.ms
                                        ? "bg-white text-neutral-950 border-white font-black shadow"
                                        : "bg-neutral-950/60 text-neutral-400 border-[#ec7c9a]/20 hover:bg-neutral-900 hover:text-white"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Column 2: Basic Avatar & Moniker & System Audio Alerts */}
                      <div className="space-y-5">
                        {/* Form Bento Section 1: Image & Basic Names */}
                        <div className="bg-[#140b25]/60 border border-white/10 p-4.5 rounded-[2rem] space-y-4 shadow-[0_0_30px_rgba(236,124,154,0.03)]">
                          <div className="border-b border-white/5 pb-2.5">
                            <h3 className="text-xs font-black text-pink-100 hover:text-white uppercase tracking-widest font-mono">
                              Basic Avatar & Moniker
                            </h3>
                            <p className="text-[9px] text-neutral-500 mt-0.5 leading-relaxed">
                              Customize standard visual descriptors for peer authentication.
                            </p>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="relative shrink-0 select-none cursor-pointer" onClick={() => avatarUploadRef.current?.click()}>
                              <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-neutral-600 to-zinc-500 opacity-20 blur-sm animate-pulse" />
                              <img
                                src={customAvatarUrl || userProfile?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser?.uid}`}
                                alt="Profile Preview"
                                referrerPolicy="no-referrer"
                                className="relative w-14 h-14 rounded-full bg-neutral-950 border-2 border-neutral-800 p-0.5 object-cover hover:scale-105 transition duration-200"
                              />
                            </div>

                            <div className="flex-1 w-full space-y-2">
                              <input
                                type="file"
                                accept="image/*"
                                ref={avatarUploadRef}
                                onChange={handleAvatarUpload}
                                className="hidden"
                              />
                              
                              <div className="flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => avatarUploadRef.current?.click()}
                                  disabled={isUploadingAvatar}
                                  className="bg-[#1c1136]/80 hover:bg-[#ec7c9a]/10 border border-white/10 hover:border-[#ec7c9a]/40 text-pink-100 px-3 py-2 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1.5 transition duration-150 cursor-pointer disabled:opacity-50 hover:scale-[1.01]"
                                >
                                  {isUploadingAvatar ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />
                                      Verifying...
                                    </>
                                  ) : (
                                    <>
                                      <Upload className="w-3.5 h-3.5 text-neutral-400" />
                                      Upload Image
                                    </>
                                  )}
                                </button>

                                {customAvatarUrl && (
                                  <span className="text-[8px] text-emerald-400 font-bold flex items-center justify-center gap-1 bg-emerald-950/20 border border-emerald-900/30 py-1 px-2 rounded-lg animate-pulse">
                                    <Check className="w-3 h-3 shrink-0" /> Verified Successfully
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Inputs Row */}
                          <div className="space-y-3 pt-1">
                            <div>
                              <label className="block text-neutral-400 text-[9px] font-extrabold uppercase tracking-widest mb-1 pl-0.5">
                                Display Name / Moniker
                              </label>
                              <input
                                type="text"
                                required
                                value={editDisplayName}
                                onChange={(e) => setEditDisplayName(e.target.value)}
                                placeholder="e.g. Satoshi"
                                className="w-full bg-neutral-950/70 border border-neutral-850 focus:border-[#ec7c9a]/40 focus:ring-1 focus:ring-[#ec7c9a]/20 rounded-xl px-3 py-2 text-xs text-neutral-200 focus:outline-none font-sans shadow-inner transition-all duration-150"
                              />
                            </div>

                            <div>
                              <label className="block text-neutral-400 text-[9px] font-extrabold uppercase tracking-widest mb-1 pl-0.5">
                                Short Bio Statement
                              </label>
                              <textarea
                                value={editBio}
                                onChange={(e) => setEditBio(e.target.value)}
                                placeholder="Give connections a brief status bio..."
                                rows={2}
                                maxLength={180}
                                className="w-full bg-neutral-950/70 border border-neutral-850 focus:border-[#ec7c9a]/40 focus:ring-1 focus:ring-[#ec7c9a]/20 rounded-xl px-3 py-2 text-xs text-neutral-200 focus:outline-none font-sans resize-none shadow-inner transition-all duration-150"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Form Bento Section 2: Peer System & Sound Alerts */}
                        <div className="bg-[#140b25]/60 border border-white/10 p-4.5 rounded-[2rem] space-y-3.5 shadow-[0_0_30px_rgba(236,124,154,0.03)]">
                          <div className="border-b border-white/5 pb-2 flex items-center justify-between">
                            <div>
                              <h3 className="text-xs font-black text-pink-100 hover:text-white uppercase tracking-widest font-mono">
                                System & Audio Alerts
                              </h3>
                              <p className="text-[9px] text-neutral-500 mt-0.5 leading-relaxed">
                                Manage real-time interactive notification sounds.
                              </p>
                            </div>
                            <Bell className="w-3.5 h-3.5 text-pink-300" />
                          </div>

                          <div className="space-y-2.5">
                            {/* Notification Sounds Toggle */}
                            <div className="bg-neutral-950/50 border border-white/5 rounded-xl p-3 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-neutral-200">Notification Sounds</p>
                                <p className="text-[9px] text-neutral-500">Audio feedback on signals</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = !notificationSounds;
                                  setNotificationSounds(nextVal);
                                  localStorage.setItem("notification_sounds", String(nextVal));
                                  showToast(`Notification sounds ${nextVal ? "enabled" : "disabled"}`, "info");
                                }}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  notificationSounds ? "bg-white" : "bg-neutral-800"
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-neutral-950 shadow ring-0 transition duration-200 ease-in-out ${
                                    notificationSounds ? "translate-x-4" : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>

                            {/* Do Not Disturb Toggle */}
                            <div className="bg-neutral-950/50 border border-white/5 rounded-xl p-3 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-neutral-200">Do Not Disturb Mode</p>
                                <p className="text-[9px] text-neutral-500">Silence all sound ringers</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVal = !doNotDisturb;
                                  setDoNotDisturb(nextVal);
                                  localStorage.setItem("do_not_disturb", String(nextVal));
                                  updateProfile({
                                    displayName: editDisplayName.trim() || userProfile?.displayName || "",
                                    avatarUrl: customAvatarUrl || userProfile?.avatarUrl || "",
                                    walletAddress: editWalletAddress ? editWalletAddress.trim() : undefined,
                                    bio: editBio.trim() ? editBio.trim() : undefined,
                                    moodEmoji: editMoodEmoji.trim() ? editMoodEmoji.trim() : undefined,
                                    githubUrl: editGithubUrl.trim() ? editGithubUrl.trim() : undefined,
                                    twitterUrl: editTwitterUrl.trim() ? editTwitterUrl.trim() : undefined,
                                    dndMode: nextVal,
                                  });
                                  showToast(`Do Not Disturb ${nextVal ? "enabled" : "disabled"}`, "info");
                                }}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  doNotDisturb ? "bg-white" : "bg-neutral-800"
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-neutral-950 shadow ring-0 transition duration-200 ease-in-out ${
                                    doNotDisturb ? "translate-x-4" : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Column 3: Secure Cyber Nodes & Address, Payment Settings */}
                      <div className="space-y-5">
                        {/* Form Bento Section 3: Web3 Credentials and Cyber Keys */}
                        <div className="bg-[#140b25]/60 border border-white/10 p-4.5 rounded-[2rem] space-y-3.5 shadow-[0_0_30px_rgba(236,124,154,0.03)]">
                          <div className="border-b border-white/5 pb-2">
                            <h3 className="text-xs font-black text-pink-100 hover:text-white uppercase tracking-widest font-mono">
                              Secure Cyber Nodes & Addresses
                            </h3>
                            <p className="text-[9px] text-neutral-500 mt-0.5 leading-relaxed">
                              Configure web3 wallets and developer handles.
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-neutral-400 text-[9px] font-extrabold uppercase tracking-widest mb-1 pl-0.5">
                                GitHub Identity Node
                              </label>
                              <div className="relative">
                                <Github className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-neutral-500" />
                                <input
                                  type="text"
                                  value={editGithubUrl}
                                  onChange={(e) => setEditGithubUrl(e.target.value)}
                                  placeholder="satoshinak"
                                  className="w-full bg-neutral-950/70 border border-neutral-850 focus:border-[#ec7c9a]/40 focus:ring-1 focus:ring-[#ec7c9a]/20 rounded-xl pl-8 pr-2 py-2 text-xs text-neutral-250 focus:outline-none font-mono shadow-inner transition duration-150"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-neutral-400 text-[9px] font-extrabold uppercase tracking-widest mb-1 pl-0.5">
                                Twitter / X Identity Node
                              </label>
                              <div className="relative">
                                <Twitter className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-neutral-500" />
                                <input
                                  type="text"
                                  value={editTwitterUrl}
                                  onChange={(e) => setEditTwitterUrl(e.target.value)}
                                  placeholder="@satoshi"
                                  className="w-full bg-neutral-950/70 border border-neutral-850 focus:border-[#ec7c9a]/40 focus:ring-1 focus:ring-[#ec7c9a]/20 rounded-xl pl-8 pr-2 py-2 text-xs text-neutral-250 focus:outline-none font-mono shadow-inner transition duration-150"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-neutral-400 text-[9px] font-extrabold uppercase tracking-widest mb-1 pl-0.5">
                              Web3 Cryptographic Wallet Link
                            </label>
                            <div className="relative">
                              <Wallet className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-neutral-500" />
                              <input
                                type="text"
                                value={editWalletAddress}
                                onChange={(e) => setEditWalletAddress(e.target.value)}
                                placeholder="Solana/Ethereum wallet public address"
                                className="w-full bg-neutral-950/70 border border-neutral-850 focus:border-[#ec7c9a]/40 focus:ring-1 focus:ring-[#ec7c9a]/20 rounded-xl pl-8 pr-3 py-2 text-[10px] text-neutral-250 focus:outline-none font-mono shadow-inner transition duration-150"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Form Bento Section 4: Web3 Wallet & Payment Management */}
                        <div className="bg-[#140b25]/60 border border-white/10 p-4.5 rounded-[2rem] space-y-3.5 shadow-[0_0_30px_rgba(236,124,154,0.03)]">
                          <div className="border-b border-white/5 pb-2 flex items-center justify-between">
                            <div>
                              <h3 className="text-xs font-black text-pink-100 hover:text-white uppercase tracking-widest font-mono">
                                Payment Settings & Fuel Keys
                              </h3>
                              <p className="text-[9px] text-neutral-500 mt-0.5 leading-relaxed">
                                Manage Web3 cryptographic tips and balance.
                              </p>
                            </div>
                            <Wallet className="w-3.5 h-3.5 text-pink-300" />
                          </div>

                          <div className="grid grid-cols-1 gap-3">
                            {/* Balance block & Deposit side by side */}
                            <div className="bg-neutral-950/50 border border-white/5 rounded-xl p-3 flex items-center justify-between">
                              <div>
                                <p className="text-[8px] uppercase tracking-wider text-neutral-500 font-bold font-mono">Wallet Fuel</p>
                                <p className="text-lg font-black text-neutral-100 font-mono mt-0.5">{walletBalance} SOL</p>
                              </div>
                              <button
                                type="button"
                                onClick={handleSimulateDeposit}
                                className="bg-[#1c1136]/80 hover:bg-[#ec7c9a]/10 border border-white/10 hover:border-[#ec7c9a]/40 text-pink-100 py-1.5 px-3 rounded-lg text-[9px] font-bold font-mono cursor-pointer transition hover:scale-[1.01]"
                              >
                                REQUEST AIRDROP
                              </button>
                            </div>

                            {/* Preference configurations */}
                            <div className="grid grid-cols-2 gap-3 items-center">
                              <div>
                                <label className="block text-neutral-400 text-[8px] font-extrabold uppercase tracking-widest mb-1.5">
                                  Tip Rate
                                </label>
                                <div className="grid grid-cols-4 gap-1">
                                  {["0.01", "0.05", "0.10", "0.50"].map((tipVal) => (
                                    <button
                                      key={tipVal}
                                      type="button"
                                      onClick={() => {
                                        setActiveTipRate(tipVal);
                                        localStorage.setItem("active_tip_rate", tipVal);
                                        showToast(`Preferred tipping rate set to ${tipVal} SOL`, "success");
                                      }}
                                      className={`py-1 rounded-md text-[8px] font-bold font-mono border transition-all duration-150 cursor-pointer text-center ${
                                        activeTipRate === tipVal
                                          ? "bg-white text-neutral-950 border-white font-black shadow"
                                          : "bg-neutral-950/60 text-neutral-400 border-[#ec7c9a]/20 hover:bg-neutral-900 hover:text-white"
                                      }`}
                                    >
                                      {tipVal}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Autoapprove toggle */}
                              <div className="bg-neutral-950/50 border border-white/5 rounded-xl p-2 flex items-center justify-between">
                                <div className="space-y-0.5">
                                  <p className="text-[10px] font-bold text-neutral-200">Auto-Tips</p>
                                  <p className="text-[8px] text-neutral-500">Auto approve tip</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextVal = !paymentAutoApprove;
                                    setPaymentAutoApprove(nextVal);
                                    localStorage.setItem("payment_auto_approve", String(nextVal));
                                    showToast(`Auto-Approve Tips ${nextVal ? "enabled" : "disabled"}`, "info");
                                  }}
                                  className={`relative inline-flex h-4.5 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                    paymentAutoApprove ? "bg-white" : "bg-neutral-800"
                                  }`}
                                >
                                  <span
                                    className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-neutral-950 shadow ring-0 transition duration-200 ease-in-out ${
                                      paymentAutoApprove ? "translate-x-3.5" : "translate-x-0"
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* Full-width Actions Bar at bottom */}
                    <div className="mt-4 flex flex-col sm:flex-row gap-4 items-center justify-between p-4 bg-[#140b25]/60 border border-white/10 rounded-2xl shadow-lg">
                      {/* Disconnect on the left */}
                      <div>
                        <button
                          type="button"
                          onClick={logout}
                          className="bg-red-950/20 border border-red-500/20 hover:border-red-500/50 text-red-400 py-2.5 px-4 rounded-xl text-xs font-bold font-mono uppercase tracking-widest cursor-pointer transition-all duration-150 flex items-center gap-2 hover:bg-red-950/30"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Disconnect Session / Logout
                        </button>
                      </div>
                      
                      {/* Action buttons on the right */}
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={handleBackToChats}
                          className="flex-1 sm:flex-initial bg-[#110724] border border-white/10 hover:bg-neutral-800 text-neutral-400 hover:text-white py-2.5 px-5 rounded-xl text-xs font-bold font-mono uppercase tracking-widest cursor-pointer transition-all duration-150 active:scale-[0.99] shadow"
                        >
                          Cancel Changes
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingProfile || isUploadingAvatar}
                          className="flex-1 sm:flex-initial bg-gradient-to-r from-neutral-100 via-white to-neutral-400 text-neutral-950 hover:opacity-95 font-black py-2.5 px-7 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl hover:scale-[1.01] transition duration-150 disabled:opacity-50"
                        >
                          {isSavingProfile ? (
                            <Loader2 className="w-4 h-4 animate-spin text-neutral-900" />
                          ) : (
                            <>
                              <Check className="w-4 h-4 text-neutral-950" />
                              Save Profile Changes
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </motion.div>
          ) : activeChatId && activeChatFriend ? (
            <div className="flex-1 flex flex-row h-full overflow-hidden">
              <motion.div
                key={activeChatId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col h-full overflow-hidden border-r border-neutral-900"
              >
                {/* Active Chat Header */}
                <div className="p-4 bg-[#0f0720]/90 backdrop-blur-md border-b border-[#ec7c9a]/20 flex items-center justify-between relative z-10 shrink-0">
                  <div
                    className="flex items-center gap-3 cursor-pointer select-none group"
                    onClick={() => setShowDetailsSidebar(!showDetailsSidebar)}
                  >
                    {/* Back button on mobile */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBackToChats();
                      }}
                      className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white md:hidden cursor-pointer mr-0.5"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    <div className="relative">
                      <img
                        src={activeChatFriend.avatarUrl}
                        alt={activeChatFriend.displayName}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-full bg-neutral-950 border border-neutral-800 object-cover group-hover:border-neutral-500 transition-all"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border border-neutral-900 ${
                          activeChatFriend.status === "online"
                            ? "bg-emerald-500 animate-pulse"
                            : "bg-neutral-600"
                        }`}
                      />
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-neutral-200 group-hover:text-white transition-colors">
                        {activeChatFriend.displayName}
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span 
                          onClick={() => {
                            navigator.clipboard.writeText(`@${activeChatFriend.username}`);
                            showToast(`Copied username @${activeChatFriend.username}`, "success");
                          }}
                          className="text-[10.5px] text-neutral-400 font-mono cursor-pointer hover:text-white hover:underline transition-all"
                          title="Click to copy username"
                        >
                          @{activeChatFriend.username}
                        </span>
                        <span className="text-[10.5px] text-neutral-600">•</span>
                        <span className={`text-[10.5px] font-mono uppercase tracking-wider font-semibold ${
                          activeChatFriend.status === "online" ? "text-emerald-400" : "text-neutral-500"
                        }`}>
                          {activeChatFriend.status === "online"
                            ? "Active now"
                            : `Offline`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {activeChatFriend.walletAddress && (
                      <span 
                        onClick={() => {
                          navigator.clipboard.writeText(activeChatFriend.walletAddress);
                          showToast("Copied wallet address to clipboard!", "success");
                        }}
                        className="hidden sm:inline-flex text-[10.5px] font-mono bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white px-2.5 py-1.5 rounded-lg items-center gap-1.5 cursor-pointer transition-all"
                        title="Click to copy full wallet address"
                      >
                        <Wallet className="w-3.5 h-3.5 text-[#ec7c9a]" />
                        {activeChatFriend.walletAddress.substring(0, 8)}...
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startCall(activeChatFriend, "audio");
                      }}
                      title="Voice call"
                      className="p-2 rounded-full bg-neutral-900/80 border border-neutral-800 text-neutral-400 hover:text-white hover:border-[#ec7c9a]/50 hover:bg-[#ec7c9a]/10 transition-all cursor-pointer flex items-center justify-center"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startCall(activeChatFriend, "video");
                      }}
                      title="Video call"
                      className="p-2 rounded-full bg-neutral-900/80 border border-neutral-800 text-neutral-400 hover:text-white hover:border-[#ec7c9a]/50 hover:bg-[#ec7c9a]/10 transition-all cursor-pointer flex items-center justify-center"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setShowDetailsSidebar(!showDetailsSidebar)}
                      title="Toggle partner details sidebar"
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                        showDetailsSidebar
                          ? "bg-neutral-800 text-white border-neutral-700"
                          : "text-neutral-500 hover:text-neutral-300 hover:bg-neutral-900 border-transparent hover:border-neutral-800"
                      }`}
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* MESSAGES THREAD PANELS */}
                <div
                  className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-neutral-950 flex flex-col pt-6"
                  id="message_feed_container"
                  onClick={() => setActiveMessagePopupId(null)}
                >
                  {activeChatMessages.length === 0 ? (
                    <div className="my-auto-only py-24 text-center">
                      <Lock className="w-5 h-5 text-[#ec7c9a] mx-auto mb-2 drop-shadow-[0_0_8px_rgba(236,124,154,0.5)]" />
                      <p className="text-xs text-pink-100">Messages are secure and end-to-end synchronized.</p>
                      <p className="text-[10px] text-pink-300/50 mt-1">Start chatting by typing a greeting below.</p>
                    </div>
                  ) : (
                    <>
                      {activeChatMessages.map((msg, index) => {
                        const isSelf = msg.senderId === currentUser?.uid;
                        
                        // Format simple readable time:
                        const dateObj = msg.timestamp ? new Date(msg.timestamp) : new Date();
                        const displayTime = isNaN(dateObj.getTime()) ? "" : dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                        return (
                          <div
                            id={`msg-${msg.id}`}
                            key={msg.id || index}
                            className={`flex items-end gap-2.5 transition-all duration-300 ${isSelf ? "justify-end" : "justify-start"}`}
                          >
                            {!isSelf && (
                              <img
                                src={(msg.senderUsername === "sovereign_bot" || msg.senderUsername === "mahi_bot") ? "https://res.cloudinary.com/dzwbn3pvh/image/upload/v1783072499/image_1_1_3_zd9aey.png" : activeChatFriend.avatarUrl}
                                alt={(msg.senderUsername === "sovereign_bot" || msg.senderUsername === "mahi_bot") ? "MAHI AI" : activeChatFriend.displayName}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-full bg-neutral-900 cursor-pointer select-none object-cover shrink-0 mb-1 border border-[#ec7c9a]/20"
                              />
                            )}

                            <div className={`flex flex-col max-w-[70%] ${isSelf ? "items-end" : "items-start"} relative group`}>
                              {/* Reactions hover picker */}
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute -top-9 ${isSelf ? "right-2" : "left-2"} bg-neutral-950/95 backdrop-blur-md border border-neutral-800/90 rounded-full py-1.5 px-3 shadow-2xl flex items-center gap-2.5 transition-all duration-200 z-50 origin-bottom ${
                                  activeMessagePopupId === msg.id
                                    ? "opacity-100 scale-100 pointer-events-auto"
                                    : "opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto scale-90 group-hover:scale-100 hover:opacity-100"
                                }`}>
                                <div className="flex items-center gap-1">
                                  {["👍", "❤️", "😂", "😮", "😢", "🙏"].map((emoji) => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() => {
                                        toggleReaction(msg.id, emoji);
                                        setActiveMessagePopupId(null);
                                      }}
                                      className="hover:scale-125 active:scale-95 transition-transform duration-100 px-1 cursor-pointer text-sm select-none"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                </div>
                                <div className="w-[1px] h-3 bg-neutral-800 shrink-0" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyingToMessage(msg);
                                    setActiveMessagePopupId(null);
                                    const inputEl = document.getElementById("chat-input-field");
                                    if (inputEl) inputEl.focus();
                                  }}
                                  className="flex items-center gap-1 text-[9px] font-bold text-neutral-400 hover:text-white transition-colors duration-100 px-1 cursor-pointer"
                                  title="Reply"
                                >
                                  <CornerUpLeft className="w-3 h-3 shrink-0" />
                                  <span className="font-mono uppercase tracking-wider">REPLY</span>
                                </button>
                                {isSelf && (
                                  <>
                                    {!msg.isSticker && !msg.audioUrl && msg.text && !msg.text.startsWith("[AI_AGENT_DEPLOY]") && (
                                      <>
                                        <div className="w-[1px] h-3 bg-neutral-800 shrink-0" />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveMessagePopupId(null);
                                            setReplyingToMessage(null);
                                            setEditingMessage(msg);
                                            setMsgText(msg.text);
                                            const inputEl = document.getElementById("chat-input-field");
                                            if (inputEl) inputEl.focus();
                                          }}
                                          className="flex items-center gap-1 text-[9px] font-bold text-neutral-400 hover:text-white transition-colors duration-100 px-1 cursor-pointer"
                                          title="Edit"
                                        >
                                          <Pencil className="w-3 h-3 shrink-0" />
                                          <span className="font-mono uppercase tracking-wider">EDIT</span>
                                        </button>
                                      </>
                                    )}
                                    <div className="w-[1px] h-3 bg-neutral-800 shrink-0" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMessagePopupId(null);
                                        if (window.confirm("Delete this message? This cannot be undone.")) {
                                          deleteMessage(msg.id);
                                        }
                                      }}
                                      className="flex items-center gap-1 text-[9px] font-bold text-red-400 hover:text-red-300 transition-colors duration-100 px-1 cursor-pointer"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-3 h-3 shrink-0" />
                                      <span className="font-mono uppercase tracking-wider">DELETE</span>
                                    </button>
                                  </>
                                )}
                              </div>

                              {/* Text message box with metallic details */}
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMessagePopupId(activeMessagePopupId === msg.id ? null : msg.id);
                                }}
                                className={
                                  msg.isSticker
                                    ? "p-1 select-none relative cursor-pointer hover:scale-105 transition-transform duration-200"
                                    : `p-3 rounded-2xl text-xs leading-relaxed break-words shadow-lg transition-all relative cursor-pointer select-none ${
                                        isSelf
                                          ? "bg-gradient-to-tr from-[#9b6bff] to-[#6d28d9] text-white font-medium rounded-br-none border border-white/10 hover:shadow-[0_0_15px_rgba(155,107,255,0.35)]"
                                          : (msg.senderUsername === "sovereign_bot" || msg.senderUsername === "mahi_bot")
                                          ? "bg-[#111936]/95 border border-[#4466ff]/40 text-neutral-100 rounded-bl-none shadow-[0_0_15px_rgba(68,102,255,0.15)] hover:border-[#4466ff]"
                                          : "bg-gradient-to-tr from-[#ec7c9a] to-[#d45577] text-white rounded-bl-none border border-white/10 hover:shadow-[0_0_15px_rgba(236,124,154,0.3)]"
                                      }`
                                }
                              >
                                {(msg.senderUsername === "sovereign_bot" || msg.senderUsername === "mahi_bot") && (
                                  <div className="flex items-center gap-1.5 text-[8.5px] font-bold text-[#5588ff] uppercase tracking-widest mb-1.5 font-mono">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#5588ff] animate-pulse" />
                                    MAHI (AI) • MAHIX
                                  </div>
                                )}
                                {msg.replyTo && !msg.isSticker && (
                                  <div
                                    className={`mb-2 px-2 py-1 rounded-lg text-[10px] flex flex-col gap-0.5 border-l-2 select-none cursor-pointer hover:bg-neutral-500/10 transition-colors ${
                                      isSelf
                                        ? "bg-black/15 text-white/90 border-white/30"
                                        : "bg-black/15 text-white/90 border-white/30"
                                    }`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const el = document.getElementById(`msg-${msg.replyTo?.id}`);
                                      if (el) {
                                        el.scrollIntoView({ behavior: "smooth", block: "center" });
                                        el.classList.add("ring-2", "ring-neutral-450", "ring-offset-2", "ring-offset-neutral-950");
                                        setTimeout(() => {
                                          el.classList.remove("ring-2", "ring-neutral-450", "ring-offset-2", "ring-offset-neutral-950");
                                        }, 1500);
                                      }
                                    }}
                                  >
                                    <div className="flex items-center gap-1 font-bold font-mono text-[8.5px] uppercase tracking-wider opacity-85">
                                      <CornerUpLeft className="w-2.5 h-2.5" />
                                      <span>@{msg.replyTo.senderUsername}</span>
                                    </div>
                                    <p className="line-clamp-1 italic font-sans text-[10px] opacity-90">{msg.replyTo.text}</p>
                                  </div>
                                )}
                                {/* Loaded attachment images or Stickers */}
                                {msg.imageUrl && (
                                  msg.isSticker ? (
 <div className="overflow-hidden rounded-xl max-w-[80px] sm:max-w-[100px] aspect-square flex items-center justify-center relative">
                                      <img
                                        src={msg.imageUrl}
                                        alt="Sticker"
                                        className="w-full h-auto object-contain select-none pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                                        onLoad={() => {
                                          if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: 'smooth' });
                                        }}
                                      />
                                      <div className="absolute bottom-0.5 right-0.5 flex items-center gap-0.5 bg-black/55 backdrop-blur-sm rounded-full px-1.5 py-0.5 select-none">
                                        <span className="text-[6px] text-neutral-300 font-mono tracking-widest uppercase">
                                          {displayTime}
                                        </span>
                                        {isSelf && (
                                          <span className={`text-[6px] font-mono tracking-widest uppercase font-bold ${msg.seen ? "text-blue-400" : "text-yellow-400"}`}>
                                            {msg.seen ? "•Seen" : "•Unseen"}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="mb-2 overflow-hidden rounded-xl border border-black/30 bg-neutral-950/65 max-w-sm relative">
                                      <img
                                        src={msg.imageUrl}
                                        alt="Message graphic"
                                        className="max-w-full max-h-56 rounded-lg object-cover hover:scale-[1.01] transition-transform duration-200 cursor-zoom-in"
                                        onLoad={() => {
                                          if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: 'smooth' });
                                        }}
                                      />
                                      {/* GIF Badge if applicable */}
                                      {(msg.imageUrl.includes(".gif") || msg.imageUrl.includes("giphy.com") || msg.imageUrl.includes("tenor.com")) && (
                                        <div className="absolute bottom-2 right-2 bg-black/70 text-pink-300 border border-pink-400/30 font-bold text-[8px] font-mono px-1.5 py-0.5 rounded uppercase tracking-wider shadow">
                                          GIF
                                        </div>
                                      )}
                                    </div>
                                  )
                                )}

                                {/* Audio Voice Note Player */}
                                {msg.audioUrl && (
                                  <VoiceMessagePlayer audioUrl={msg.audioUrl} isSelf={isSelf} />
                                )}
                                
                                {msg.text && (() => {
                                  if (msg.text.startsWith("[AI_AGENT_DEPLOY]")) {
                                    try {
                                      const data = JSON.parse(msg.text.slice("[AI_AGENT_DEPLOY]".length));
                                      return (
                                        <div className="flex flex-col gap-2.5 p-1 w-72 max-w-full text-zinc-100 select-text">
                                          <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                            <div className="flex items-center gap-2">
                                              <Bot className="w-5 h-5 text-pink-400 animate-pulse" />
                                              <div>
                                                <h4 className="text-[11px] font-black tracking-widest font-mono text-white uppercase">{data.name}</h4>
                                                <span className="text-[9px] text-pink-300 font-mono">{data.model}</span>
                                              </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-2 py-0.5">
                                              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping" />
                                              <span className="text-[8px] font-bold font-mono text-green-400 tracking-wider uppercase">ACTIVE</span>
                                            </div>
                                          </div>

                                          <div className="space-y-1.5 text-[10px] font-sans text-neutral-300 bg-black/40 p-2.5 rounded-lg border border-white/5">
                                            <p className="font-mono text-[8px] uppercase tracking-wider text-zinc-500">Node Directives</p>
                                            <p className="leading-relaxed italic">"{data.directive}"</p>
                                          </div>

                                          <div className="grid grid-cols-2 gap-2 text-center font-mono text-[9px]">
                                            <div className="bg-white/5 border border-white/5 rounded-lg p-1.5">
                                              <span className="text-zinc-500 text-[8px] uppercase tracking-wider block mb-0.5">Escrow Funding</span>
                                              <span className="font-black text-white">{data.funding} SOL</span>
                                            </div>
                                            <div className="bg-white/5 border border-white/5 rounded-lg p-1.5">
                                              <span className="text-zinc-500 text-[8px] uppercase tracking-wider block mb-0.5">Est. Yield (APR)</span>
                                              <span className="font-black text-pink-400">{data.yield || "+1.25%"}</span>
                                            </div>
                                            <div className="bg-white/5 border border-white/5 rounded-lg p-1.5">
                                              <span className="text-zinc-500 text-[8px] uppercase tracking-wider block mb-0.5">Node Uptime</span>
                                              <span className="font-black text-neutral-300">{data.uptime || "99.9%"}</span>
                                            </div>
                                            <div className="bg-white/5 border border-white/5 rounded-lg p-1.5">
                                              <span className="text-zinc-500 text-[8px] uppercase tracking-wider block mb-0.5">Virtual Shards</span>
                                              <span className="font-black text-blue-400">10 vCPUs</span>
                                            </div>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => showToast(`Synchronized telemetry connection to "${data.name}"`, "info")}
                                            className="w-full mt-1 py-1 px-2 rounded bg-[#ec7c9a]/15 hover:bg-[#ec7c9a]/25 border border-[#ec7c9a]/30 text-pink-300 hover:text-pink-200 text-[9px] font-black font-mono tracking-widest uppercase transition-all cursor-pointer"
                                          >
                                            RE-PING TELEMETRY NODE
                                          </button>
                                        </div>
                                      );
                                    } catch (e) {
                                      // Fallback below
                                    }
                                  }

                                  if (msg.text.startsWith("[WEB3_PAYMENT]")) {
                                    try {
                                      const data = JSON.parse(msg.text.slice("[WEB3_PAYMENT]".length));
                                      return (
                                        <div className="flex flex-col gap-2 p-1 w-64 max-w-full text-zinc-100">
                                          <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                                            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                                              <Coins className="w-5 h-5 animate-pulse" />
                                            </div>
                                            <div>
                                              <h4 className="text-[10px] font-black tracking-widest font-mono text-emerald-400 uppercase">PAYMENT SUCCESSFUL</h4>
                                              <span className="text-[8px] text-zinc-500 font-mono uppercase tracking-wider">Secured Web3 State</span>
                                            </div>
                                          </div>

                                          <div className="text-center py-2.5 bg-emerald-950/20 border border-emerald-500/10 rounded-xl my-0.5">
                                            <p className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Total Transferred</p>
                                            <p className="text-2xl font-black font-mono text-emerald-400 tracking-tight mt-0.5 drop-shadow-[0_0_10px_rgba(52,211,153,0.2)]">
                                              {data.amount} SOL
                                            </p>
                                          </div>

                                          <div className="space-y-1.5 text-[9px] font-mono text-zinc-400 bg-black/30 p-2 rounded-lg border border-white/5">
                                            <div className="flex justify-between">
                                              <span>RECIPIENT:</span>
                                              <span className="text-white font-bold">{data.recipient}</span>
                                            </div>
                                            <div className="flex justify-between gap-2">
                                              <span>MEMO:</span>
                                              <span className="text-zinc-300 text-right truncate max-w-[150px]" title={data.memo}>
                                                {data.memo}
                                              </span>
                                            </div>
                                            <div className="flex justify-between">
                                              <span>SPEED RATE:</span>
                                              <span className="text-purple-300 font-bold uppercase">{data.speed}</span>
                                            </div>
                                          </div>

                                          <div className="flex items-center justify-between text-[8px] font-mono text-zinc-500 bg-white/5 px-2 py-1 rounded-md mt-0.5">
                                            <span className="truncate max-w-[140px]" title={data.txId}>SIGN: {data.txId}</span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                navigator.clipboard.writeText(data.txId);
                                                showToast("Transaction signature copied to clipboard!", "success");
                                              }}
                                              className="p-1 hover:text-white transition-colors cursor-pointer"
                                              title="Copy Signature"
                                            >
                                              <Copy className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    } catch (e) {
                                      // Fallback below
                                    }
                                  }

                                  return <p className="font-sans whitespace-pre-wrap select-text">{msg.text}</p>;
                                })()}
                              </div>

                              {/* Metadata and reactions pill wrapper */}
                              <div className={`flex items-center gap-1.5 mt-0.5 px-1 select-none ${isSelf ? "flex-row-reverse" : "flex-row"}`}>
                                {!msg.isSticker && (
                                  <p className="text-[8px] text-neutral-500 font-mono tracking-widest uppercase select-none">
                                    {displayTime}
                                    {msg.edited && <span className="italic normal-case ml-1 opacity-75">· edited</span>}
                                  </p>
                                )}

                                {isSelf && !msg.isSticker && (
                                  <p
                                    className={`text-[8px] font-mono tracking-widest uppercase select-none font-bold ${
                                      msg.seen ? "text-blue-400" : "text-yellow-400"
                                    }`}
                                  >
                                    {msg.seen ? "Seen" : "Unseen"}
                                  </p>
                                )}

                                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                  <div className="flex items-center gap-1 flex-wrap">
                                    {Object.entries(msg.reactions).map(([emoji, uids]) => {
                                      const uidsList = Array.isArray(uids) ? (uids as string[]) : [];
                                      if (uidsList.length === 0) return null;
                                      const hasReacted = uidsList.includes(currentUser?.uid);
                                      return (
                                        <button
                                          key={emoji}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            toggleReaction(msg.id, emoji);
                                          }}
                                          title={uidsList.length === 1 ? "1 reaction" : `${uidsList.length} reactions`}
                                          className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono border transition-all cursor-pointer ${
                                            hasReacted
                                              ? "bg-white/10 text-white border-white/25 font-bold scale-105"
                                              : "bg-neutral-900/65 text-neutral-400 border-neutral-800/80 hover:border-neutral-700/80"
                                          }`}
                                        >
                                          <span>{emoji}</span>
                                          <span className="text-[8.5px] opacity-80">{uidsList.length}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      <AnimatePresence>
                        {isFriendTyping && (
                          <motion.div
                            id="is-typing-indicator-bubble"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            transition={{ duration: 0.2 }}
                            className="flex items-end gap-2.5 justify-start py-2"
                          >
                            {activeChatFriend && (
                              <img
                                src={activeChatFriend.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${activeChatFriend.uid}`}
                                alt={activeChatFriend.displayName}
                                className="w-[28px] h-[28px] rounded-full border border-neutral-800 shadow-md object-cover select-none"
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <div className="flex flex-col max-w-[70%] items-start relative">
                              <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 text-neutral-100 rounded-bl-none shadow-lg flex items-center gap-1.5 animate-pulse">
                                <span className="text-[11px] text-neutral-400 font-medium mr-1 select-none">
                                  @{activeChatFriend?.username} is writing
                                </span>
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:-0.3s]" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:-0.15s]" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Anchor ref */}
                      <div ref={scrollRef} />
                    </>
                  )}
                </div>

                {/* MESSAGE SEED INPUT BAR API */}
                <div className="relative p-4 bg-gradient-to-b from-[#160a29]/95 to-[#0a0512]/98 backdrop-blur-xl border-t border-white/[0.08] shrink-0 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#ec7c9a]/40 to-transparent" />
                  <AnimatePresence>
                    {editingMessage && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-3 bg-neutral-900 border border-[#ec7c9a]/40 rounded-xl p-3 flex items-start gap-4 justify-between select-none overflow-hidden"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="p-1.5 rounded-lg bg-neutral-950 text-[#ec7c9a] mt-0.5 shrink-0 border border-[#ec7c9a]/30">
                            <Pencil className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold font-mono text-[#ec7c9a] uppercase tracking-wider">
                              Editing message
                            </p>
                            <p className="text-xs text-neutral-300 line-clamp-1 italic mt-0.5 font-sans">
                              {editingMessage.text}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessage(null);
                            setMsgText("");
                          }}
                          className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-500 hover:text-white transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <AnimatePresence>
                    {replyingToMessage && !editingMessage && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-3 bg-neutral-900 border border-neutral-800/80 rounded-xl p-3 flex items-start gap-4 justify-between select-none overflow-hidden"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="p-1.5 rounded-lg bg-neutral-950 text-neutral-400 mt-0.5 shrink-0 border border-neutral-800/50">
                            <CornerUpLeft className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold font-mono text-neutral-400 uppercase tracking-wider">
                              Replying to <span className="text-white">@{replyingToMessage.senderUsername}</span>
                            </p>
                            <p className="text-xs text-neutral-300 line-clamp-1 italic mt-0.5 font-sans">
                              {replyingToMessage.text || (replyingToMessage.imageUrl ? "📷 Image attachment" : "")}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReplyingToMessage(null)}
                          className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-500 hover:text-white transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Rich Overlay Pickers */}
                  <AnimatePresence>
                    {showGifPicker && (
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 15 }}
                        className="absolute bottom-16 left-0 right-0 bg-[#0f0720]/95 border border-[#ec7c9a]/30 rounded-2xl shadow-2xl z-50 p-3 flex flex-col gap-2.5 max-h-80 overflow-hidden backdrop-blur-md"
                      >
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-xs font-bold font-mono text-pink-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            GIF SEARCH
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowGifPicker(false)}
                            className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Search Giphy or view trending..."
                          value={gifSearchQuery}
                          onChange={(e) => {
                            setGifSearchQuery(e.target.value);
                            searchGifs(e.target.value);
                          }}
                          className="bg-[#1b1030] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-[#ec7c9a]/50 w-full"
                        />
                        <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-1.5 max-h-48 custom-scrollbar">
                          {isLoadingGifs ? (
                             <div className="col-span-3 flex items-center justify-center py-8">
                               <Loader2 className="w-6 h-6 animate-spin text-pink-400" />
                             </div>
                           ) : gifResults.length > 0 ? (
                             gifResults.map((gif) => (
                               <button
                                 key={gif.id}
                                 type="button"
                                 onClick={async () => {
                                   await sendMessage("", gif.url);
                                   playSendSound();
                                   setShowGifPicker(false);
                                   showToast("GIF sent successfully!", "success");
                                 }}
                                 className="rounded-lg overflow-hidden border border-white/5 hover:border-[#ec7c9a]/50 transition-all aspect-video relative group cursor-pointer"
                               >
                                 <img src={gif.url} alt={gif.title} className="w-full h-full object-cover" />
                                 <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[9px] text-white">
                                   Send GIF
                                 </div>
                               </button>
                             ))
                           ) : (
                             DEFAULT_GIFS.filter(gif => gif.title.toLowerCase().includes(gifSearchQuery.toLowerCase())).map((gif) => (
                               <button
                                 key={gif.id}
                                 type="button"
                                 onClick={async () => {
                                   await sendMessage("", gif.url);
                                   playSendSound();
                                   setShowGifPicker(false);
                                   showToast("GIF sent successfully!", "success");
                                 }}
                                 className="rounded-lg overflow-hidden border border-white/5 hover:border-[#ec7c9a]/50 transition-all aspect-video relative group cursor-pointer"
                               >
                                 <img src={gif.url} alt={gif.title} className="w-full h-full object-cover" />
                                 <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[9px] text-white">
                                   Send GIF
                                 </div>
                               </button>
                             ))
                           )}
                        </div>
                      </motion.div>
                    )}

                    {showStickerPicker && (
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 15 }}
                        className="absolute bottom-16 left-0 right-0 bg-[#0f0720]/95 border border-[#ec7c9a]/30 rounded-2xl shadow-2xl z-50 p-3 flex flex-col gap-2.5 max-h-80 overflow-hidden backdrop-blur-md"
                      >
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-xs font-bold font-mono text-pink-300 flex items-center gap-1.5">
                            <Smile className="w-3.5 h-3.5 text-pink-400" />
                            STICKER EXPRESSIONS
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowStickerPicker(false)}
                            className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex-1 overflow-y-auto grid grid-cols-4 gap-3 max-h-56 p-1 custom-scrollbar">
                          {DEFAULT_STICKERS.map((sticker) => (
                            <button
                              key={sticker.id}
                              type="button"
                              onClick={async () => {
                                await sendMessage("", sticker.url, replyingToMessage ? { id: replyingToMessage.id, senderUsername: replyingToMessage.senderUsername, text: replyingToMessage.text } : undefined, undefined, true);
                                playSendSound();
                                setReplyingToMessage(null);
                                setShowStickerPicker(false);
                                showToast("Sticker sent successfully!", "success");
                              }}
                              className="p-1.5 rounded-xl border border-white/5 hover:border-[#ec7c9a]/40 bg-white/5 hover:bg-white/10 transition-all flex flex-col items-center justify-center aspect-square cursor-pointer hover:scale-105"
                              title={sticker.name}
                            >
                              <img src={sticker.url} alt={sticker.name} className="w-10 h-10 object-contain" />
                              <span className="text-[8px] text-neutral-400 mt-1 truncate max-w-full font-mono">{sticker.name}</span>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <form onSubmit={handleSendMessage} className="flex items-center gap-3 relative">
                    {isUploadingVoice && (
                      <div className="absolute inset-0 bg-[#0f0720]/90 rounded-xl flex items-center justify-center gap-2 z-30">
                        <Loader2 className="w-4.5 h-4.5 animate-spin text-pink-400" />
                        <span className="text-[10px] text-pink-300 font-mono uppercase tracking-wider">Sending secure voice note...</span>
                      </div>
                    )}

                    {isRecording ? (
                      <div className="flex-1 flex items-center justify-between bg-red-950/20 border border-red-500/20 rounded-xl px-4 py-2 transition-all">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-xs text-red-200 font-mono uppercase tracking-wider">
                            Voice Note: {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, "0")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={cancelRecording}
                            className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white text-xs hover:border-red-500/30 transition-all cursor-pointer"
                          >
                            Discard
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sendOnStopRef.current = true;
                              stopRecording();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-all cursor-pointer shadow-md shadow-red-500/20"
                          >
                            Stop & Send
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Image attachment button */}
                        <input
                          type="file"
                          accept="image/*"
                          ref={fileInputRef}
                          onChange={handleImageAttachment}
                          className="hidden"
                          id="img_upload_trigger"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isUploadingImage}
                            onClick={() => fileInputRef.current?.click()}
                            title="Attach image"
                            className="relative w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-b from-white/[0.10] to-white/[0.02] border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.35)] text-neutral-300 hover:text-white hover:from-white/[0.16] hover:to-white/[0.04] hover:border-white/25 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_14px_rgba(255,255,255,0.15)] hover:scale-[1.08] active:scale-95 transition-all duration-200 cursor-pointer disabled:opacity-50"
                          >
                            {isUploadingImage ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <ImageIcon className="w-[17px] h-[17px]" strokeWidth={2} />
                            )}
                          </button>

                          {/* AI Agent Deploy Button */}
                          <button
                            type="button"
                            onClick={() => {
                              if (activeChatId) {
                                triggerBotResponse(activeChatId, "/bot");
                              }
                            }}
                            title="Chat with MAHI AI (MAHIX)"
                            className="relative w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-b from-[#4466ff]/25 to-[#4466ff]/[0.04] border border-[#4466ff]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.35)] text-[#8ba3ff] hover:text-[#aebfff] hover:border-[#4466ff]/70 hover:from-[#4466ff]/40 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_16px_rgba(68,102,255,0.45)] hover:scale-[1.08] active:scale-95 transition-all duration-200 cursor-pointer"
                          >
                            <Bot className="w-[17px] h-[17px] animate-pulse" strokeWidth={2} />
                          </button>

                          {/* Make Payment Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setShowPaymentModal(true);
                              setShowDeployModal(false);
                            }}
                            title="Send Web3 Payment Token"
                            className="relative w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-b from-emerald-500/25 to-emerald-500/[0.04] border border-emerald-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.35)] text-emerald-300 hover:text-emerald-200 hover:border-emerald-400/70 hover:from-emerald-500/40 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_16px_rgba(16,185,129,0.45)] hover:scale-[1.08] active:scale-95 transition-all duration-200 cursor-pointer"
                          >
                            <Coins className="w-[17px] h-[17px]" strokeWidth={2} />
                          </button>

                          {/* GIF Selector button */}
                          <button
                            type="button"
                            onClick={() => {
                              setShowGifPicker(!showGifPicker);
                              setShowStickerPicker(false);
                            }}
                            title="Send GIF"
                            className={`relative w-9 h-9 rounded-full flex items-center justify-center border text-[9.5px] font-extrabold font-mono tracking-tight transition-all duration-200 cursor-pointer active:scale-95 ${
                              showGifPicker
                                ? "bg-gradient-to-b from-[#ec7c9a]/45 to-[#d45577]/20 border-[#ec7c9a]/70 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_16px_rgba(236,124,154,0.5)] scale-[1.08]"
                                : "bg-gradient-to-b from-[#ec7c9a]/20 to-[#ec7c9a]/[0.04] border-[#ec7c9a]/25 text-pink-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.35)] hover:text-white hover:border-[#ec7c9a]/70 hover:from-[#ec7c9a]/40 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_16px_rgba(236,124,154,0.45)] hover:scale-[1.08]"
                            }`}
                          >
                            GIF
                          </button>

                          {/* Sticker Selector button */}
                          <button
                            type="button"
                            onClick={() => {
                              setShowStickerPicker(!showStickerPicker);
                              setShowGifPicker(false);
                            }}
                            title="Send sticker"
                            className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer active:scale-95 ${
                              showStickerPicker
                                ? "bg-gradient-to-b from-[#ec7c9a]/45 to-[#d45577]/20 border-[#ec7c9a]/70 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_16px_rgba(236,124,154,0.5)] scale-[1.08]"
                                : "bg-gradient-to-b from-[#ec7c9a]/20 to-[#ec7c9a]/[0.04] border-[#ec7c9a]/25 text-pink-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.35)] hover:text-white hover:border-[#ec7c9a]/70 hover:from-[#ec7c9a]/40 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_16px_rgba(236,124,154,0.45)] hover:scale-[1.08]"
                            }`}
                          >
                            <Smile className="w-[17px] h-[17px]" strokeWidth={2} />
                          </button>

                          {/* Voice Record trigger button */}
                          <button
                            type="button"
                            onClick={() => {
                              setShowGifPicker(false);
                              setShowStickerPicker(false);
                              startRecording();
                            }}
                            title="Record voice note"
                            className="relative w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-b from-[#9b6bff]/25 to-[#9b6bff]/[0.04] border border-[#9b6bff]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.35)] text-[#c3a6ff] hover:text-[#dcc9ff] hover:border-[#9b6bff]/70 hover:from-[#9b6bff]/40 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_16px_rgba(155,107,255,0.45)] hover:scale-[1.08] active:scale-95 transition-all duration-200 cursor-pointer"
                          >
                            <Mic className="w-[17px] h-[17px]" strokeWidth={2} />
                          </button>
                        </div>

                        <input
                          id="chat-input-field"
                          type="text"
                          value={msgText}
                          onChange={(e) => {
                            setMsgText(e.target.value);
                            handleInputChange();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Escape" && editingMessage) {
                              setEditingMessage(null);
                              setMsgText("");
                            }
                          }}
                          placeholder={
                            isUploadingImage
                              ? "Uploading image attachment..."
                              : editingMessage
                              ? "Edit your message..."
                              : `Message securely @${activeChatFriend.username}...`
                          }
                          className="flex-1 bg-white/[0.04] border border-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:bg-white/[0.06] focus:border-[#ec7c9a]/50 focus:ring-1 focus:ring-[#ec7c9a]/30 focus:shadow-[0_0_14px_rgba(236,124,154,0.15)] transition-all font-sans"
                          disabled={isUploadingImage}
                        />

                        <button
                          type="submit"
                          disabled={!msgText.trim()}
                          title={editingMessage ? "Save edit" : "Send"}
                          className="relative w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-b from-[#b58aff] via-[#ec7c9a] to-[#d45577] text-white hover:brightness-110 hover:scale-[1.08] active:scale-95 transition-all font-bold duration-200 disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_16px_rgba(236,124,154,0.5)] border border-white/20 shrink-0"
                        >
                          {editingMessage ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                        </button>
                      </>
                    )}
                  </form>
                </div>
              </motion.div>

              {/* Partner Details Sidebar (High Fidelity Flyout) */}
              <AnimatePresence>
                {showDetailsSidebar && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 320 }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ type: "spring", damping: 28, stiffness: 200 }}
                    className="border-l border-neutral-800/80 bg-neutral-900/40 backdrop-blur-md h-full flex flex-col shrink-0 overflow-y-auto"
                    id="partner_sidebar_panel"
                  >
                    {/* Sidebar Header */}
                    <div className="p-4 border-b border-neutral-800/60 flex items-center justify-between">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-neutral-500" />
                        Chat Profile details
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDetailsSidebar(false)}
                        className="p-1 rounded hover:bg-neutral-850 text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-5 flex-1 space-y-6">
                      {/* Avatar Hero */}
                      <div className="text-center">
                        <div className="relative inline-block mx-auto">
                          <img
                            src={activeChatFriend.avatarUrl}
                            alt={activeChatFriend.displayName}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 rounded-full bg-neutral-950 border border-neutral-850 p-1 object-cover"
                          />
                          <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border border-neutral-950 flex items-center justify-center text-[8px] text-neutral-950 font-black shadow-md" title="Active">
                            ✓
                          </span>
                        </div>

                        <h3 className="text-sm font-extrabold text-neutral-100 mt-3">
                          {activeChatFriend.displayName}
                        </h3>
                        <p className="text-[10px] text-neutral-500 font-mono mt-0.5">
                          @{activeChatFriend.username}
                        </p>

                        <div className="mt-3.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-950 border border-neutral-850">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              activeChatFriend.status === "online"
                                ? "bg-emerald-500 animate-pulse"
                                : "bg-neutral-600"
                            }`}
                          />
                          <span className="text-[10px] font-medium text-neutral-400 capitalize">
                            {activeChatFriend.status === "online" ? "Active Connection" : "Offline"}
                          </span>
                        </div>
                      </div>

                      {/* Bio status section */}
                      <div className="space-y-1.5">
                        <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider block">
                          Personal Bio
                        </span>
                        <div className="p-3 bg-neutral-950/40 border border-neutral-850 rounded-xl relative overflow-hidden">
                          <p className="text-xs text-neutral-300 leading-normal font-sans italic whitespace-pre-wrap">
                            {activeChatFriend.bio || "No custom status bio provided yet."}
                          </p>
                        </div>
                      </div>

                      {/* Social Integrations */}
                      <div className="space-y-2">
                        <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider block">
                          Verified Links
                        </span>

                        <div className="space-y-1.5">
                          {activeChatFriend.githubUrl ? (
                            <a
                              href={`https://github.com/${activeChatFriend.githubUrl}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between p-2.5 bg-neutral-950 hover:bg-neutral-900 border border-neutral-850 hover:border-neutral-750 rounded-xl text-neutral-300 hover:text-white transition-all group cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <Github className="w-4 h-4 text-neutral-500 group-hover:text-neutral-300" />
                                <span className="text-[11px] font-mono">{activeChatFriend.githubUrl}</span>
                              </div>
                              <ExternalLink className="w-3 h-3 text-neutral-600" />
                            </a>
                          ) : (
                            <div className="p-2.5 bg-neutral-950/30 border border-neutral-850 border-dashed rounded-xl text-center">
                              <span className="text-[10px] text-neutral-600 italic">No GitHub account linked</span>
                            </div>
                          )}

                          {activeChatFriend.twitterUrl ? (
                            <a
                              href={`https://twitter.com/${activeChatFriend.twitterUrl.replace('@', '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between p-2.5 bg-neutral-950 hover:bg-neutral-900 border border-neutral-850 hover:border-neutral-750 rounded-xl text-neutral-300 hover:text-white transition-all group cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <Twitter className="w-4 h-4 text-neutral-500 group-hover:text-neutral-300" />
                                <span className="text-[11px] font-mono">{activeChatFriend.twitterUrl}</span>
                              </div>
                              <ExternalLink className="w-3 h-3 text-neutral-600" />
                            </a>
                          ) : (
                            <div className="p-2.5 bg-neutral-950/30 border border-neutral-850 border-dashed rounded-xl text-center">
                              <span className="text-[10px] text-neutral-600 italic">No Twitter address linked</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Cryptocurrency address card */}
                      {activeChatFriend.walletAddress && (
                        <div className="space-y-1.5">
                          <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider block">
                            Cryptocurrency Wallet
                          </span>
                          <div className="bg-neutral-950/60 p-3 border border-neutral-850 rounded-xl">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[9px] text-neutral-400 font-mono select-all truncate">
                                {activeChatFriend.walletAddress}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(activeChatFriend.walletAddress || "");
                                  showToast("Wallet address copied safely to clipboard!", "success");
                                }}
                                className="p-1 rounded bg-neutral-950 hover:bg-neutral-850 text-neutral-400 hover:text-white border border-neutral-800 transition-colors cursor-pointer shrink-0"
                                title="Copy address"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="text-[8px] text-neutral-600 font-bold block mt-1 uppercase tracking-wider">
                              Solana / Ethereum / EVM Address
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            // Immersive, high-fidelity Web3 Control Panel Greeting Screen
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none bg-transparent overflow-y-auto custom-scrollbar">
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="max-w-2xl w-full text-left space-y-6 my-auto py-8"
              >
                {/* System Status Top Label */}
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ec7c9a]"></span>
                    </span>
                    <span className="text-[10px] uppercase font-mono tracking-widest text-[#ec7c9a] font-bold">
                      COSMIC MESSAGING ENVIRONMENT • SECURE NODE ACTIVE
                    </span>
                  </div>
                  <span className="text-[9px] font-mono text-pink-300/40">
                    UTC {new Date().toISOString().substring(11, 16)}
                  </span>
                </div>

                {/* Dashboard Header Profile Details */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-6 bg-gradient-to-br from-[#160c2b]/95 to-[#0e071e]/95 border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(236,124,154,0.08)] relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#ec7c9a]/5 blur-2xl pointer-events-none group-hover:bg-[#ec7c9a]/10 transition-colors" />
                  <div className="flex items-center gap-5">
                    <img
                      src={userProfile?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser?.uid}`}
                      alt="Current User"
                      className="w-16 h-16 rounded-full bg-[#1c0d38] border border-[#ec7c9a]/35 object-cover shadow-inner"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-pink-100 flex items-center gap-1.5">
                        Welcome, {userProfile?.displayName || "Guest Agent"}
                      </h3>
                      <p 
                        onClick={() => {
                          if (userProfile?.username) {
                            navigator.clipboard.writeText(`@${userProfile.username}`);
                            showToast(`Copied username @${userProfile.username}`, "success");
                          }
                        }}
                        className="text-xs sm:text-sm text-pink-300/60 hover:text-pink-100 hover:underline font-mono mt-1 cursor-pointer transition-all inline-block"
                        title="Click to copy username"
                      >
                        @{userProfile?.username || "unknown"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end justify-center min-w-[170px]">
                    <span className="text-[10px] uppercase tracking-wider text-pink-300/40 font-bold">Cryptographic Wallet</span>
                    {userProfile?.walletAddress ? (
                      <span 
                        onClick={() => {
                          navigator.clipboard.writeText(userProfile.walletAddress || "");
                          showToast("Copied wallet address to clipboard!", "success");
                        }}
                        className="text-[11px] font-mono font-medium text-pink-200 select-all bg-[#0f0720] border border-white/5 hover:border-pink-500/20 px-3 py-1.5 rounded-lg mt-1 block max-w-[160px] truncate cursor-pointer transition-all" 
                        title="Click to copy full wallet address"
                      >
                        {userProfile.walletAddress}
                      </span>
                    ) : (
                      <button 
                        onClick={() => handleSelectTab("settings")}
                        className="text-[11px] text-[#ec7c9a] font-semibold underline hover:text-white mt-1 cursor-pointer"
                      >
                        Link a cryptographics wallet
                      </button>
                    )}
                  </div>
                </div>

                {/* Network Metrics Cards Grid */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-[#140b25]/60 border border-white/5 rounded-xl shadow-[0_0_30px_rgba(236,124,154,0.02)]">
                    <span className="text-[8px] uppercase font-mono tracking-widest text-pink-300/50 font-bold block">
                      Connection Match
                    </span>
                    <span className="text-lg font-black text-[#ec7c9a] font-mono mt-1 block">
                      {friends.length} active
                    </span>
                  </div>
                  <div className="p-3 bg-[#140b25]/60 border border-white/5 rounded-xl shadow-[0_0_30px_rgba(236,124,154,0.02)]">
                    <span className="text-[8px] uppercase font-mono tracking-widest text-pink-300/50 font-bold block">
                      Secure Latency
                    </span>
                    <span className="text-lg font-black text-pink-200 font-mono mt-1 block">
                      &lt; 9ms
                    </span>
                  </div>
                  <div className="p-3 bg-[#140b25]/60 border border-white/5 rounded-xl shadow-[0_0_30px_rgba(236,124,154,0.02)]">
                    <span className="text-[8px] uppercase font-mono tracking-widest text-pink-300/50 font-bold block">
                      P2P Encryption
                    </span>
                    <span className="text-lg font-black text-pink-200 font-mono mt-1 block">
                      AES-256
                    </span>
                  </div>
                </div>

                {/* Interactive Navigation Shortcuts label */}
                <div className="space-y-3">
                  <h4 className="text-[10px] uppercase font-mono tracking-widest text-pink-300/40 font-bold pl-1">
                    Direct Console Shortcuts
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Inbox card */}
                    <button
                      onClick={() => handleSelectTab("chats")}
                      className="text-left p-4 bg-[#140b25]/50 border border-white/5 hover:border-[#ec7c9a]/40 hover:bg-[#1f113a]/50 transition-all rounded-2xl group cursor-pointer"
                    >
                      <div className="p-2 w-9 h-9 rounded-xl bg-[#0c0816] border border-white/5 text-pink-300/60 group-hover:text-white transition-colors flex items-center justify-center">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold text-pink-100 mt-3 group-hover:text-white">
                        Direct Messages
                      </h4>
                      <p className="text-[10px] text-pink-300/40 mt-1 leading-relaxed">
                        Access active chat rooms and chat directly with your approved peers.
                      </p>
                    </button>

                    {/* Friends Search card */}
                    <button
                      onClick={() => handleSelectTab("friends")}
                      className="text-left p-4 bg-[#140b25]/50 border border-white/5 hover:border-[#ec7c9a]/40 hover:bg-[#1f113a]/50 transition-all rounded-2xl group cursor-pointer"
                    >
                      <div className="p-2 w-9 h-9 rounded-xl bg-[#0c0816] border border-white/5 text-pink-300/60 group-hover:text-white transition-colors flex items-center justify-center">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold text-pink-100 mt-3 group-hover:text-white">
                        Invite Match
                      </h4>
                      <p className="text-[10px] text-pink-300/40 mt-1 leading-relaxed">
                        Search standard usernames and send real-time secure friend invitations.
                      </p>
                    </button>

                    {/* Settings card */}
                    <button
                      onClick={() => handleSelectTab("settings")}
                      className="text-left p-4 bg-[#140b25]/50 border border-white/5 hover:border-[#ec7c9a]/40 hover:bg-[#1f113a]/50 transition-all rounded-2xl group cursor-pointer"
                    >
                      <div className="p-2 w-9 h-9 rounded-xl bg-[#0c0816] border border-white/5 text-pink-300/60 group-hover:text-white transition-colors flex items-center justify-center">
                        <Settings className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold text-pink-100 mt-3 group-hover:text-white">
                        Configure profile
                      </h4>
                      <p className="text-[10px] text-pink-300/40 mt-1 leading-relaxed">
                        Update customized visual avatar, cryptographic key strings, and status bio.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Sub-note footer */}
                <p className="text-[10px] text-pink-300/40 font-medium leading-relaxed bg-[#140b25]/45 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-pink-200 block mb-0.5">💡 Direct P2P Encryption Guidelines</span>
                  Please ensure standard alphanumeric entries inside standard usernames. Crypto keys handles EVM compatible chains and other standard protocols. Select any match above or on the sidebar pane to dispatch real-time messages.
                </p>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Dynamic Non-Blocking Premium Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-[100] max-w-sm w-full bg-neutral-900/95 backdrop-blur-xl border border-neutral-800/80 rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-3 text-sm select-none pointer-events-auto hover:border-neutral-700 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                toastMsg.type === "success" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse" :
                toastMsg.type === "error" ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" :
                "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"
              }`} />
              <p className="text-xs font-semibold text-neutral-200 truncate">
                {toastMsg.text}
              </p>
            </div>
            <button
              onClick={() => setToastMsg(null)}
              className="text-neutral-500 hover:text-neutral-300 p-0.5 rounded transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Agent Deployment Modal overlay */}
      <AnimatePresence>
        {showDeployModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isDeploying) setShowDeployModal(false);
              }}
              className="absolute inset-0 bg-neutral-950/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#0f0720]/95 border border-[#ec7c9a]/45 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative z-10 overflow-hidden backdrop-blur-xl"
            >
              {/* Card headers */}
              <div className="flex items-start justify-between border-b border-white/5 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#ec7c9a]/10 border border-[#ec7c9a]/20 text-pink-400">
                    <Bot className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black tracking-widest font-mono text-white uppercase">SHARD AGENT DEPLOYER</h3>
                    <p className="text-[10px] text-pink-300/60 font-mono mt-0.5">Deploy customized smart agents directly to ORE clusters</p>
                  </div>
                </div>
                {!isDeploying && (
                  <button
                    onClick={() => setShowDeployModal(false)}
                    className="p-1.5 rounded-lg border border-white/5 text-neutral-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Wallet node balance card */}
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/5 mb-5 select-none">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-pink-400" />
                  <span className="text-[10px] font-bold font-mono text-neutral-400">NODE ACTIVE WALLET</span>
                </div>
                <span className="text-xs font-black font-mono text-white">{walletBalance} SOL</span>
              </div>

              {/* Deployment Loading state / Live console logs */}
              {isDeploying ? (
                <div className="space-y-4 py-2">
                  <div className="flex flex-col items-center justify-center py-4 gap-2">
                    <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
                    <span className="text-xs font-black font-mono text-pink-400 tracking-widest uppercase animate-pulse">PROVISIONING SECURE NODE SHARDS...</span>
                  </div>

                  {/* Terminal emulator container */}
                  <div className="bg-black/80 border border-white/5 rounded-xl p-3.5 h-48 overflow-y-auto font-mono text-[9px] text-zinc-400 space-y-1.5 custom-scrollbar">
                    {deploymentLogs.map((log, lIdx) => {
                      const isHeader = log.startsWith("▶") || log.startsWith("✓");
                      return (
                        <div key={lIdx} className={`${isHeader ? "text-pink-400 font-bold" : "text-neutral-400"} leading-relaxed`}>
                          {log}
                        </div>
                      );
                    })}
                    <span className="inline-block w-1.5 h-3 bg-pink-400 animate-pulse ml-1" />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Name field */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Agent Identifier</label>
                    <input
                      type="text"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#ec7c9a]/50 focus:ring-1 focus:ring-[#ec7c9a]/30 transition-all font-mono"
                      placeholder="e.g. Arb Miner Node"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Model drop down selector */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Model Core Architecture</label>
                      <select
                        value={agentModel}
                        onChange={(e) => setAgentModel(e.target.value)}
                        className="w-full bg-[#0c0816] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#ec7c9a]/50 transition-all font-mono cursor-pointer"
                      >
                        <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                        <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
                        <option value="gemma-2-9b">Gemma-2 9B</option>
                      </select>
                    </div>

                    {/* Funding amount input */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Shard Funding Escrow (SOL)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.05"
                        max={parseFloat(walletBalance)}
                        value={agentFunding}
                        onChange={(e) => setAgentFunding(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#ec7c9a]/50 transition-all font-mono"
                      />
                    </div>
                  </div>

                  {/* Directive field */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Node Target Directives</label>
                    <textarea
                      value={agentDirective}
                      onChange={(e) => setAgentDirective(e.target.value)}
                      rows={3}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#ec7c9a]/50 transition-all font-sans resize-none leading-relaxed"
                      placeholder="Specify strict operational rules or AI intelligence directives..."
                    />
                  </div>

                  {/* Operational Warnings */}
                  <p className="text-[8.5px] text-pink-300/40 font-mono leading-relaxed bg-[#140b25]/45 p-3 rounded-xl border border-white/5">
                    <span className="font-bold text-pink-300 uppercase tracking-widest block mb-0.5">⚠️ DEPLOYMENT LEDGER NOTICE</span>
                    Deploying this customized AI proxy will immediately transfer and secure your selected SOL amount in an escrow smart contract on-chain. Disassembling active proxies will release the remaining shard credits to your node.
                  </p>

                  {/* Action triggers */}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowDeployModal(false)}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-500 text-neutral-400 hover:text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      ABORT
                    </button>
                    <button
                      type="button"
                      onClick={executeAgentDeployment}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#ec7c9a] to-[#d45577] text-white hover:brightness-110 shadow-lg shadow-[#ec7c9a]/15 text-xs font-black font-mono tracking-widest uppercase transition-all cursor-pointer"
                    >
                      LAUNCH PROVISION
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Web3 Secure Payment Modal overlay */}
      <AnimatePresence>
        {showPaymentModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isPaying) setShowPaymentModal(false);
              }}
              className="absolute inset-0 bg-neutral-950/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#0c0d16]/95 border border-emerald-500/40 rounded-3xl w-full max-w-md p-6 shadow-2xl relative z-10 overflow-hidden backdrop-blur-xl"
            >
              {/* Card headers */}
              <div className="flex items-start justify-between border-b border-white/5 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    <Coins className="w-5 h-5 animate-bounce" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black tracking-widest font-mono text-emerald-400 uppercase">SECURE PAYMENT DISPATCH</h3>
                    <p className="text-[10px] text-zinc-500 font-mono mt-0.5">Settle instant off-grid smart contract transactions</p>
                  </div>
                </div>
                {!isPaying && (
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    className="p-1.5 rounded-lg border border-white/5 text-neutral-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Wallet node balance card */}
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/5 mb-5 select-none">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                  <span className="text-[10px] font-bold font-mono text-neutral-400">NODE ACTIVE WALLET</span>
                </div>
                <span className="text-xs font-black font-mono text-white">{walletBalance} SOL</span>
              </div>

              {/* Secure Web3 Transaction step processor */}
              {isPaying ? (
                <div className="py-6 space-y-6">
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                    <span className="text-xs font-black font-mono text-emerald-400 tracking-widest uppercase animate-pulse">EXECUTING PROTOCOL FLOW...</span>
                  </div>

                  {/* Transaction Steps indicators */}
                  <div className="space-y-3 font-mono text-[10px] px-2 bg-black/40 p-4 rounded-2xl border border-white/5">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">1. SECURE EPHEMERAL SIGNATURE</span>
                      <span className={paymentStep >= 1 ? "text-emerald-400 font-bold" : "text-zinc-600"}>
                        {paymentStep === 1 ? "PROCESSING..." : paymentStep > 1 ? "✓ COMPLETED" : "PENDING..."}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">2. BROADCASTING TO ORE RPC NODES</span>
                      <span className={paymentStep >= 2 ? "text-emerald-400 font-bold" : "text-zinc-600"}>
                        {paymentStep === 2 ? "PROCESSING..." : paymentStep > 2 ? "✓ COMPLETED" : "PENDING..."}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">3. MEMPOOL BLOCK CONFIRMATION</span>
                      <span className={paymentStep >= 3 ? "text-emerald-400 font-bold animate-pulse" : "text-zinc-600"}>
                        {paymentStep === 3 ? "CONFIRMING..." : "PENDING..."}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Recipient Field */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Recipient Peer Node</label>
                    <input
                      type="text"
                      disabled
                      value={paymentRecipient}
                      className="w-full bg-black/30 border border-white/5 rounded-xl px-3.5 py-2.5 text-xs text-zinc-400 font-mono cursor-not-allowed"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Amount Input */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Transfer Amount (SOL)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.01"
                        max={parseFloat(walletBalance)}
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 transition-all font-mono"
                      />
                    </div>

                    {/* Transaction speed selector */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Mempool Priority</label>
                      <select
                        value={paymentSpeed}
                        onChange={(e) => setPaymentSpeed(e.target.value)}
                        className="w-full bg-[#070c16] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 transition-all font-mono cursor-pointer"
                      >
                        <option value="standard">Standard Fee</option>
                        <option value="fast">Priority Fee</option>
                        <option value="instant">Instant (Turbo)</option>
                      </select>
                    </div>
                  </div>

                  {/* Memo description field */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono tracking-widest text-zinc-400 uppercase">Secure Memo Reference</label>
                    <input
                      type="text"
                      value={paymentMemo}
                      onChange={(e) => setPaymentMemo(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50 transition-all font-sans"
                      placeholder="e.g. Services fee or node cluster sync fee"
                    />
                  </div>

                  {/* Security stamp warning footer */}
                  <div className="flex gap-2 p-2.5 bg-emerald-500/5 rounded-xl border border-emerald-500/10 text-[8.5px] text-emerald-400/60 font-mono leading-relaxed select-none">
                    <Shield className="w-4 h-4 shrink-0 text-emerald-400 animate-pulse mt-0.5" />
                    <div>
                      <span className="font-bold text-emerald-400 uppercase block">CRYPTOGRAPHIC COMPLIANCE</span>
                      Transactions are irreversible. Secure private nodes maintain end-to-end consensus. Double check receipt address before dispatching funds.
                    </div>
                  </div>

                  {/* Action triggers */}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowPaymentModal(false)}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-500 text-neutral-400 hover:text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      ABORT
                    </button>
                    <button
                      type="button"
                      onClick={executeWeb3Payment}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:brightness-110 shadow-lg shadow-emerald-500/15 text-xs font-black font-mono tracking-widest uppercase transition-all cursor-pointer"
                    >
                      DISPATCH FUNDS
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
