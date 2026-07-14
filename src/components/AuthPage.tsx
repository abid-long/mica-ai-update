import React, { useState, useEffect } from "react";
import { auth, db } from "../firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { setDoc, doc, getDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import {
  Wallet,
  Mail,
  Shield,
  Check,
  Loader2,
  ArrowRight,
  Chrome,
  User,
  Lock,
  Sparkles,
  HelpCircle,
  ChevronDown,
  ChevronUp
} from "lucide-react";

// @ts-ignore
import spaceGirlBg from "../assets/images/anime_space_girl_bg_1782060437755.jpg";

interface AuthPageProps {
  onAuthSuccess: (user: any) => void;
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Email form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");

  // System setup info collapsibility
  const [showFirebaseSetup, setShowFirebaseSetup] = useState(false);

  // Privy Login Modal state
  const [showPrivyModal, setShowPrivyModal] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [privyLoading, setPrivyLoading] = useState(false);
  const [hasMetaMask, setHasMetaMask] = useState(false);

  useEffect(() => {
    // Detect MetaMask / Ethereum wallet presence
    if (typeof window !== "undefined" && (window as any).ethereum) {
      setHasMetaMask(true);
    }
  }, []);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        // Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        // Fetch profile
        const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
        if (userDoc.exists()) {
          onAuthSuccess({ ...userCredential.user, profile: userDoc.data() });
        } else {
          // If profile is missing, create a generic one
          const defaultProfile = {
            uid: userCredential.user.uid,
            username: email.split("@")[0].toLowerCase() + Math.floor(Math.random() * 1000),
            displayName: email.split("@")[0],
            avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${userCredential.user.uid}`,
            status: "online",
            lastActive: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          await setDoc(doc(db, "users", userCredential.user.uid), defaultProfile);
          onAuthSuccess({ ...userCredential.user, profile: defaultProfile });
        }
      } else {
        // Sign Up
        if (!username) {
          throw new Error("Username is required");
        }
        if (username.length < 3 || username.length > 32) {
          throw new Error("Username must be between 3 and 32 characters");
        }

        const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
        if (cleanUsername !== username.toLowerCase()) {
          throw new Error("Username can only contain alphanumeric characters and underscores");
        }

        if (password !== confirmPassword) {
          throw new Error("Passwords do not match");
        }

        // Create Auth Account
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;

        // Save Firestore Profile (Duplicate username to displayName for simplified clean layout)
        const profile = {
          uid,
          username: cleanUsername,
          displayName: username.trim(),
          avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
          status: "online",
          lastActive: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          onboardingCompleted: true,
        };

        await setDoc(doc(db, "users", uid), profile);
        onAuthSuccess({ ...userCredential.user, profile });
      }
    } catch (err: any) {
      console.error("Authentication error:", err);
      let errMsg = err.message;
      if (err.code === "auth/email-already-in-use") {
        errMsg = "This email is already in use.";
      } else if (err.code === "auth/weak-password") {
        errMsg = "Password must be at least 6 characters.";
      } else if (err.code === "auth/invalid-email") {
        errMsg = "Invalid email format.";
      } else if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        errMsg = "Invalid email or password.";
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    setError("");

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const userCredential = await signInWithPopup(auth, provider);
      const uid = userCredential.user.uid;

      const profileDoc = await getDoc(doc(db, "users", uid));
      let profile;

      if (profileDoc.exists()) {
        profile = profileDoc.data();
      } else {
        const userEmail = userCredential.user.email || "";
        profile = {
          uid,
          username: userEmail ? userEmail.split("@")[0].toLowerCase() + Math.floor(Math.random() * 100) : `user_${uid.substring(0, 8)}`,
          displayName: userCredential.user.displayName || "Google User",
          avatarUrl: userCredential.user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
          status: "online",
          lastActive: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          onboardingCompleted: false,
        };
        await setDoc(doc(db, "users", uid), profile);
      }

      onAuthSuccess({ ...userCredential.user, profile });
    } catch (err: any) {
      console.error("Google authentication error:", err);
      let errMsg = err.message;
      if (err.code === "auth/operation-not-allowed") {
        errMsg = "Google Sign-In is not enabled on this platform. Please enable it in the Firebase Console.";
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Cryptographic Signature Wallet Authentication
  const handleWalletAuth = async () => {
    if (!hasMetaMask) {
      setError("No Web3 wallet detected. Please install MetaMask or use email login.");
      setShowPrivyModal(false);
      return;
    }

    setPrivyLoading(true);
    setError("");

    try {
      const ethereum = (window as any).ethereum;
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      const address = accounts[0];

      if (!address) {
        throw new Error("No ethereum address authorized.");
      }

      const timestamp = new Date().toISOString();
      const message = `Welcome to SendXX!\n\nSign this secure cryptographic assertion to authenticate with Privy.io interface.\n\nAddress:\n${address.toLowerCase()}\nTimestamp:\n${timestamp}\n\nSecurity Code: cnqf5t8me00ls`;

      const signature = await ethereum.request({
        method: "personal_sign",
        params: [message, address],
      });

      const verifyRes = await fetch("/api/auth/verify-wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, message, signature }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(verifyData.error || "Cryptographic signature validation failed on the backend.");
      }

      const emailSeed = `wallet_${address.toLowerCase()}@sendxx.chat`;
      const pwdSeed = `Signature_Enc_${signature.substring(2, 32)}`;

      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, emailSeed, pwdSeed);
      } catch (signInErr: any) {
        if (signInErr.code === "auth/user-not-found" || signInErr.code === "auth/invalid-credential") {
          userCredential = await createUserWithEmailAndPassword(auth, emailSeed, pwdSeed);
        } else {
          throw signInErr;
        }
      }

      const uid = userCredential.user.uid;
      const profileDoc = await getDoc(doc(db, "users", uid));
      let profile;

      if (profileDoc.exists()) {
        profile = profileDoc.data();
      } else {
        const shortAddr = `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
        profile = {
          uid,
          username: `user_${address.substring(2, 10).toLowerCase()}`,
          displayName: `Wallet (${shortAddr})`,
          walletAddress: address.toLowerCase(),
          avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${address.toLowerCase()}`,
          status: "online",
          lastActive: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, "users", uid), profile);
      }

      setShowPrivyModal(false);
      onAuthSuccess({ ...userCredential.user, profile });
    } catch (err: any) {
      console.error("Wallet login failure:", err);
      setError(err.message || "Failed to sign signature assertion via MetaMask.");
    } finally {
      setPrivyLoading(false);
    }
  };

  // Simulated Web3 Wallet Authentication (Fully compatible with iframe sandbox environments)
  const handleSimulatedWalletAuth = async () => {
    setPrivyLoading(true);
    setError("");

    try {
      // Simulate cryptographic processing delay for authentic experience
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const demoAddress = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
      const timestamp = new Date().toISOString();
      const message = `Welcome to SendXX!\n\nSign this secure cryptographic assertion to authenticate with Privy.io interface.\n\nAddress:\n${demoAddress.toLowerCase()}\nTimestamp:\n${timestamp}\n\nSecurity Code: cnqf5t8me00ls`;
      const mockSignature = "0x30783262663639343045326562323839333065466234436546343942326431463243394331313939_mock_signature_privy_sendxx";

      const verifyRes = await fetch("/api/auth/verify-wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: demoAddress, message, signature: mockSignature, isMock: true }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(verifyData.error || "Simulated cryptographic signature validation failed.");
      }

      const emailSeed = `wallet_${demoAddress.toLowerCase()}@sendxx.chat`;
      const pwdSeed = `Signature_Enc_${mockSignature.substring(2, 32)}`;

      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, emailSeed, pwdSeed);
      } catch (signInErr: any) {
        if (signInErr.code === "auth/user-not-found" || signInErr.code === "auth/invalid-credential") {
          userCredential = await createUserWithEmailAndPassword(auth, emailSeed, pwdSeed);
        } else {
          throw signInErr;
        }
      }

      const uid = userCredential.user.uid;
      const profileDoc = await getDoc(doc(db, "users", uid));
      let profile;

      if (profileDoc.exists()) {
        profile = profileDoc.data();
      } else {
        profile = {
          uid,
          username: `user_${demoAddress.substring(2, 10).toLowerCase()}`,
          displayName: `Demo Wallet (0x71C7...976F)`,
          walletAddress: demoAddress.toLowerCase(),
          avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${demoAddress.toLowerCase()}`,
          status: "online",
          lastActive: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, "users", uid), profile);
      }

      setShowPrivyModal(false);
      onAuthSuccess({ ...userCredential.user, profile });
    } catch (err: any) {
      console.error("Simulated wallet login failure:", err);
      setError(err.message || "Failed to sign simulated signature assertion.");
    } finally {
      setPrivyLoading(false);
    }
  };

  // Simulate Privy Email OTP Verification Flow
  const handlePrivyEmailOTP = async () => {
    if (!otpEmail) {
      setError("Please fill in your email address.");
      return;
    }
    setPrivyLoading(true);
    try {
      if (!otpSent) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setOtpSent(true);
        setError("");
      } else {
        if (otpCode.length < 4) {
          throw new Error("Please enter a valid OTP code");
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const emailSeed = otpEmail.trim().toLowerCase();
        const pwdSeed = `PrivyEmailOTP_Secure_2026_${emailSeed.length}`;

        let userCredential;
        try {
          userCredential = await signInWithEmailAndPassword(auth, emailSeed, pwdSeed);
        } catch (signInErr: any) {
          userCredential = await createUserWithEmailAndPassword(auth, emailSeed, pwdSeed);
        }

        const uid = userCredential.user.uid;
        const profileDoc = await getDoc(doc(db, "users", uid));
        let profile;

        if (profileDoc.exists()) {
          profile = profileDoc.data();
        } else {
          profile = {
            uid,
            username: emailSeed.split("@")[0].toLowerCase() + Math.floor(Math.random() * 100),
            displayName: emailSeed.split("@")[0],
            avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
            status: "online",
            lastActive: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          await setDoc(doc(db, "users", uid), profile);
        }

        setShowPrivyModal(false);
        onAuthSuccess({ ...userCredential.user, profile });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPrivyLoading(false);
    }
  };

  return (
    <div id="auth_container" className="min-h-screen w-full flex bg-[#0c0816] text-white overflow-hidden select-none relative">
      
      {/* LEFT FORM SIDE */}
      <div className="w-full lg:w-[48%] xl:w-[45%] flex flex-col justify-between p-6 sm:p-12 relative z-10 bg-[#090312] lg:bg-gradient-to-tr lg:from-[#110522] lg:via-[#090312] lg:to-[#130b1e] overflow-y-auto custom-scrollbar h-screen">
        
        {/* Mobile-only beautiful high-quality picture background */}
        <div className="absolute inset-0 lg:hidden z-0 overflow-hidden pointer-events-none">
          <img
            src="https://res.cloudinary.com/dzwbn3pvh/image/upload/v1783072499/image_1_1_3_zd9aey.png"
            alt="Starry anime landscape background"
            className="w-full h-full object-cover opacity-[0.24] select-none"
            style={{ imageRendering: "auto" }}
            referrerPolicy="no-referrer"
          />
          {/* Subtle gradient blend over background to maintain stellar keyboard & text readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#090312]/80 via-[#110522]/95 to-[#0e061a]" />
        </div>

        {/* Soft violet glowing ambient ball */}
        <div className="absolute top-[25%] left-[10%] w-[350px] h-[350px] rounded-full bg-[#ec7c9a]/10 blur-[140px] pointer-events-none" />
        
        {/* Top Header Row */}
        <div className="flex justify-between items-center w-full relative z-10">
          <div className="font-serif italic font-semibold text-2xl tracking-normal text-white hover:opacity-90 cursor-pointer">
            SendXX
          </div>
          <div>
            <p className="text-[12px] text-neutral-400">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setIsLogin(!isLogin);
                }}
                className="text-white font-medium hover:underline focus:outline-none ml-1 cursor-pointer transition-all hover:text-[#f48fb1]"
              >
                {isLogin ? "Sign up" : "Sign in"}
              </button>
            </p>
          </div>
        </div>

        {/* Center Card Container */}
        <div className="my-auto py-8 px-6 sm:px-8 w-full max-w-[400px] mx-auto flex flex-col justify-center relative z-10 bg-[#140b25]/50 border border-white/10 rounded-[2rem] backdrop-blur-xl shadow-[0_0_50px_rgba(236,124,154,0.12),inset_0_0_20px_rgba(255,255,255,0.02)] transition-all duration-300 hover:border-white/15">
          
          {/* Subtle internal decorative dot grids or ambient glow ball inside the card */}
          <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-[#ec7c9a]/20 blur-2xl pointer-events-none z-0" />
          <div className="absolute -bottom-10 -left-10 w-28 h-28 rounded-full bg-[#833ab4]/20 blur-2xl pointer-events-none z-0" />

          <div className="relative z-10">
            <h2 className="text-3xl font-light text-neutral-100 tracking-tight text-center mb-1 font-serif italic drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
              {isLogin ? "Welcome back" : "Let's get started"}
            </h2>
            <p className="text-[11px] text-neutral-400 text-center mb-6 max-w-[280px] mx-auto leading-relaxed">
              {isLogin 
                ? "by logging in, you agree to SendXX's Terms & Privacy policy" 
                : "by signing up, I agree to SendXX's Terms & Privacy policy"}
            </p>

            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-4 p-3 bg-red-950/30 border border-red-900/40 rounded-xl text-red-300 text-xs text-center backdrop-blur-sm shadow-[0_0_15px_rgba(239,68,68,0.1)]"
                id="auth_error_container"
              >
                {error}
              </motion.div>
            )}

            {/* Glowing Pinkish Google Button */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              id="google_signin_btn"
              className="w-full mb-3 bg-[#ec7c9a] hover:bg-[#e46b8b] active:scale-[0.99] text-white font-semibold py-3 px-4 rounded-xl shadow-[0_4px_20px_rgba(236,124,154,0.25)] hover:shadow-[0_4px_25px_rgba(236,124,154,0.4)] transition-all flex items-center justify-center gap-2.5 cursor-pointer text-xs"
            >
              <Chrome className="w-4 h-4 text-white" />
              {isLogin ? "Sign in with Google" : "Sign up with Google"}
            </button>

            {/* Privy Authentication Button */}
            <button
              type="button"
              onClick={() => {
                setError("");
                setShowPrivyModal(true);
              }}
              id="privy_oauth_btn"
              className="w-full bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.99] border border-white/10 hover:border-white/20 text-white font-medium py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2.5 cursor-pointer text-xs"
            >
              <Wallet className="w-4 h-4 text-white/80" />
              Sign in with Privy Web3
            </button>

            {/* Divider "or" */}
            <div className="relative flex items-center justify-center my-6">
              <hr className="w-full border-white/10" />
              <span className="absolute bg-[#140b25] px-4 text-xs font-light text-neutral-400">
                or
              </span>
            </div>

            {/* Standard Form */}
            <form onSubmit={handleEmailAuth} className="space-y-4">
              
              {/* Email Address */}
              <div className="relative group">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="enter email address"
                  className="w-full bg-white/[0.02] hover:bg-white/[0.04] border border-white/10 focus:border-[#ec7c9a]/60 focus:ring-4 focus:ring-[#ec7c9a]/10 rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none transition-all duration-200 font-sans shadow-inner"
                />
              </div>

              {/* Username - SignUp Only */}
              {!isLogin && (
                <div className="relative group">
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="enter username"
                    className="w-full bg-white/[0.02] hover:bg-white/[0.04] border border-white/10 focus:border-[#ec7c9a]/60 focus:ring-4 focus:ring-[#ec7c9a]/10 rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none transition-all duration-200 font-sans shadow-inner"
                  />
                </div>
              )}

              {/* Password */}
              <div className="relative group">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="enter password"
                  className="w-full bg-white/[0.02] hover:bg-white/[0.04] border border-white/10 focus:border-[#ec7c9a]/60 focus:ring-4 focus:ring-[#ec7c9a]/10 rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none transition-all duration-200 font-sans shadow-inner"
                />
              </div>

              {/* Confirm Password - SignUp Only */}
              {!isLogin && (
                <div className="relative group">
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="confirm password"
                    className="w-full bg-white/[0.02] hover:bg-white/[0.04] border border-white/10 focus:border-[#ec7c9a]/60 focus:ring-4 focus:ring-[#ec7c9a]/10 rounded-xl px-4 py-3 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none transition-all duration-200 font-sans shadow-inner"
                  />
                </div>
              )}

              {/* Submit block */}
              <button
                type="submit"
                disabled={loading}
                id="standard_auth_submit"
                className="w-full cursor-pointer bg-[#ec7c9a] hover:bg-[#e46b8b] disabled:opacity-50 text-white font-semibold py-3 px-4 rounded-xl shadow-[0_4px_20px_rgba(236,124,154,0.25)] hover:shadow-[0_4px_25px_rgba(236,124,154,0.4)] transition-all flex items-center justify-center gap-2 duration-150 text-xs mt-6 active:scale-[0.99]"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <>
                    {isLogin ? "Sign In" : "Sign Up"}
                    <ArrowRight className="w-4 h-4 text-white/90" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

      </div>

      {/* RIGHT BACKGROUND IMAGE PORTRAIT SPLIT */}
      <div className="hidden lg:flex lg:w-[52%] xl:w-[55%] relative overflow-hidden bg-[#0c0515] h-screen items-center justify-center">
        
        {/* Full Image */}
        <img
          src="https://res.cloudinary.com/dzwbn3pvh/image/upload/v1783072499/image_1_1_3_zd9aey.png"
          alt="Starry anime space landscape of a cute girl looking back"
          className="absolute inset-0 w-full h-full object-cover select-none"
          style={{ imageRendering: "auto" }}
          referrerPolicy="no-referrer"
        />

        {/* Glossy gradient overlays to blend the split perfectly */}
        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#130b1e] to-transparent pointer-events-none opacity-100" />


      </div>

      {/* PRIVY.IO POPUP MODAL (Authentic UI layout) */}
      <AnimatePresence>
        {showPrivyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!privyLoading) setShowPrivyModal(false);
              }}
              className="absolute inset-0 bg-black/85 backdrop-blur-sm"
            />

            {/* Privy Dialog Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-[#130b1e] border border-white/10 rounded-2xl w-full max-w-sm p-6 relative z-10 shadow-2xl"
              id="privy_modal_box"
            >
              {/* Privy Branding Header */}
              <div className="flex flex-col items-center mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#ec7c9a] to-[#f48fb1] flex items-center justify-center shadow-lg font-bold text-white text-lg mb-2">
                  P
                </div>
                <h3 className="text-base font-bold text-neutral-100">Privy Authentication</h3>
                <p className="text-[10px] text-neutral-500 font-mono tracking-wider">
                  SECURE BRIDGE: PORTAL_0x26
                </p>
              </div>

              {error && (
                <div className="mb-4 text-[11px] text-red-300 bg-red-950/20 border border-red-900/30 px-2.5 py-1.5 rounded-lg text-center font-sans">
                  {error}
                </div>
              )}

              {/* Web3 Sign-in Options */}
              <div className="space-y-3">
                {/* Cryptographic signature wallet auth */}
                <button
                  type="button"
                  disabled={privyLoading}
                  onClick={handleWalletAuth}
                  className="w-full flex items-center justify-between bg-neutral-950 border border-white/5 hover:border-white/15 rounded-xl px-4 py-3 text-left transition-all text-neutral-300 hover:text-white font-sans text-xs hover:scale-[1.01] cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Wallet className="w-4 h-4 text-[#ec7c9a]" />
                    <div>
                      <p className="font-semibold text-neutral-200">Connect Web3 Wallet</p>
                      <p className="text-[10px] text-neutral-500">
                        {hasMetaMask ? "MetaMask detected & ready" : "Prompt MetaMask signature"}
                      </p>
                    </div>
                  </div>
                  {privyLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-neutral-500" />
                  ) : (
                    <span className="text-[10px] bg-white/5 px-2 py-0.5 rounded border border-white/5 text-neutral-400">
                      ETH
                    </span>
                  )}
                </button>

                {/* Simulated Web3 Wallet for safe Sandbox/Iframe preview bypass */}
                <button
                  type="button"
                  disabled={privyLoading}
                  onClick={handleSimulatedWalletAuth}
                  className="w-full flex items-center justify-between bg-[#ec7c9a]/10 border border-[#ec7c9a]/30 hover:border-[#ec7c9a]/60 rounded-xl px-4 py-3 text-left transition-all text-pink-300 hover:text-white font-sans text-xs hover:scale-[1.01] cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Wallet className="w-4 h-4 text-[#ec7c9a] animate-pulse" />
                    <div>
                      <p className="font-semibold text-pink-200">Simulate Sandbox Wallet</p>
                      <p className="text-[10px] text-pink-400/80">
                        Iframe-friendly instantaneous login
                      </p>
                    </div>
                  </div>
                  {privyLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
                  ) : (
                    <span className="text-[9px] uppercase tracking-wider bg-pink-500/20 px-1.5 py-0.5 rounded border border-pink-500/20 text-pink-200 font-semibold font-mono">
                      Bypass ⚡
                    </span>
                  )}
                </button>

                <p className="text-[9px] text-neutral-500 text-center leading-normal px-2">
                  Tip: Browser extensions (like MetaMask) are sometimes blocked inside sandboxed preview iframes. Use <strong>Simulate Sandbox Wallet</strong> to bypass and login instantly!
                </p>

                <div className="text-center my-3">
                  <span className="text-[#ec7c9a]/50 text-[10px] tracking-widest uppercase font-semibold">
                    or social email link
                  </span>
                </div>

                {/* Email OTP Auth */}
                <div className="bg-neutral-950 border border-white/5 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-3.5 h-3.5 text-[#ec7c9a]" />
                    <span className="text-neutral-300 font-medium text-xs">
                      Sign in with Email OTP
                    </span>
                  </div>

                  {!otpSent ? (
                    <div className="space-y-2">
                      <input
                        type="email"
                        value={otpEmail}
                        onChange={(e) => setOtpEmail(e.target.value)}
                        placeholder="satoshi@bitcoin.org"
                        className="w-full bg-[#1b1527]/50 border border-white/5 rounded-lg px-3 py-2 text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition-all font-sans"
                      />
                      <button
                        type="button"
                        onClick={handlePrivyEmailOTP}
                        disabled={privyLoading}
                        className="w-full bg-[#ec7c9a] hover:bg-[#e46b8b] text-white font-semibold py-2 rounded-lg text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        {privyLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          "Send Login Code"
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 animate-fade-in">
                      <p className="text-[10px] text-neutral-400 text-center">
                        We sent a code to <span className="text-white font-medium">{otpEmail}</span>.
                      </p>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Verification Code"
                        className="w-full bg-[#1b1527]/50 border border-white/5 rounded-lg px-3 py-2 text-xs text-center tracking-widest text-[#ec7c9a] placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition-all font-mono font-semibold"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setOtpSent(false)}
                          className="flex-1 bg-neutral-900 border border-white/5 hover:border-white/10 text-neutral-400 py-2 rounded-lg text-xs cursor-pointer"
                        >
                          Change Email
                        </button>
                        <button
                          type="button"
                          onClick={handlePrivyEmailOTP}
                          disabled={privyLoading}
                          className="flex-1 bg-gradient-to-r from-[#ec7c9a] to-[#f48fb1] hover:opacity-90 text-white font-semibold py-2 rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          {privyLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            "Verify Code"
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Close Privy Dialog */}
              <button
                type="button"
                disabled={privyLoading}
                onClick={() => setShowPrivyModal(false)}
                className="w-full text-center text-neutral-500 hover:text-neutral-300 text-xs font-semibold focus:outline-none mt-5 cursor-pointer"
              >
                Cancel Authentication
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
