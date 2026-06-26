import React, { useState, useMemo } from "react";
import {
  ShieldCheck,
  Mail,
  ChevronDown,
  Check,
  Globe,
  Loader2,
  Lock,
  Database,
  Cloud,
  ChevronLeft,
  Sparkles,
  Info,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../contexts/AppContext";
import { cn } from "../lib/utils";
import { CURRENCY_DATA } from "../lib/currencies";
import { auth } from "../lib/firebase";
import { isSignInWithEmailLink, signInWithEmailLink } from "firebase/auth";

export function Login() {
  const {
    signIn,
    signInWithEmail,
    signInWithPassword,
    signUpWithPassword,
    sendPasswordResetEmail,
    updateSettings,
    settings,
    enableLocalMode,
    user,
    backupLocalDataToFirestore,
    addToast,
    clearNotification,
  } = useApp();

  const [localError, setLocalError] = useState<{
    message: string;
    isUserNotFound: boolean;
  } | null>(null);
  const [isConfirmingMagicLink, setIsConfirmingMagicLink] = useState(
    () =>
      isSignInWithEmailLink(auth, window.location.href) &&
      !window.localStorage.getItem("emailForSignIn")
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [usePassword, setUsePassword] = useState(true);
  const [isEmailView, setIsEmailView] = useState(() => {
    // Enable email view directly if confirming email magic link
    return (
      isSignInWithEmailLink(auth, window.location.href) &&
      !window.localStorage.getItem("emailForSignIn")
    );
  });
  const [showWelcome, setShowWelcome] = useState(() => {
    return !isSignInWithEmailLink(auth, window.location.href);
  });
  const [emailSent, setEmailSent] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(
    settings.currency || "USD"
  );
  const [currencySearch, setCurrencySearch] = useState("");

  const allCurrencies = useMemo(() => {
    return Object.values(CURRENCY_DATA)
      .filter(
        (curr) =>
          curr.name.toLowerCase().includes(currencySearch.toLowerCase()) ||
          curr.code.toLowerCase().includes(currencySearch.toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [currencySearch]);

  const handleCurrencySelect = (code: string) => {
    setSelectedCurrency(code);
    updateSettings({ currency: code });
    setIsCurrencyOpen(false);
  };

  const onGoogleSignIn = async () => {
    setLoading("google");
    try {
      await signIn();
    } finally {
      setLoading(null);
    }
  };

  const onConfirmMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading("magic-confirm");
    try {
      await signInWithEmailLink(auth, email, window.location.href);
      window.localStorage.removeItem("emailForSignIn");
      addToast(
        "Successfully completed magic link sign in!",
        "success",
        4000,
        "Signed In"
      );
      setIsConfirmingMagicLink(false);
    } catch (err: any) {
      addToast(
        err?.message || "Failed to confirm email link.",
        "error",
        5000,
        "Verification Failed"
      );
    } finally {
      setLoading(null);
    }
  };

  const onEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLocalError(null);
    clearNotification();

    if (isForgotPassword) {
      setLoading("reset");
      try {
        await sendPasswordResetEmail(email);
        setIsForgotPassword(false);
        addToast(
          "Instructions to reset your password have been dispatched.",
          "success",
          5000,
          "Reset Dispatched"
        );
      } catch (error) {
        // AppContext handles notifications
      } finally {
        setLoading(null);
      }
      return;
    }

    if (usePassword) {
      if (!password) return;
      setLoading("password");
      try {
        if (isSignUp) {
          await signUpWithPassword(email, password);
        } else {
          await signInWithPassword(email, password);
        }
      } catch (error: any) {
        const errCode = error?.code || "";
        const devMsg = error?.message || "";

        let friendlyMessage =
          "Sign-In authentication failed. Check your password or try again.";
        let isUserNotFound = false;

        if (
          errCode === "auth/user-not-found" ||
          devMsg.includes("user-not-found") ||
          errCode === "auth/invalid-credential" ||
          devMsg.includes("invalid-credential") ||
          devMsg.includes("INVALID_LOGIN_CREDENTIALS")
        ) {
          if (isSignUp) {
            friendlyMessage =
              "Failed to register. Please try a different email or check password constraints.";
          } else {
            friendlyMessage =
              "You are not a valid user! No account is associated with this email. Please create an account.";
            isUserNotFound = true;
          }
        } else {
          friendlyMessage =
            devMsg || "Authentication failed. Please verify credentials.";
        }

        setLocalError({
          message: friendlyMessage,
          isUserNotFound: isUserNotFound && !isSignUp,
        });
        clearNotification();
      } finally {
        setLoading(null);
      }
    } else {
      setLoading("email");
      try {
        await signInWithEmail(email);
        setEmailSent(true);
      } catch (error) {
        // AppContext handles notifications
      } finally {
        setLoading(null);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-[#eadeff] flex items-center justify-center font-sans overflow-hidden p-4 md:p-8 select-none relative">
      {/* Subtle background abstract shapes */}
      <div className="absolute top-[15%] left-[8%] w-3 h-3 bg-[#a855f7] rounded-full opacity-80" />
      <div className="absolute bottom-[20%] right-[10%] w-4 h-4 border-[2px] border-[#a855f7]/30 rounded-sm rotate-45" />
      <div className="absolute top-[20%] right-[15%] w-20 h-2 border-[2px] border-white/40 rounded-full -rotate-12" />
      <div className="absolute bottom-[15%] left-[15%] w-1.5 h-1.5 bg-[#fbbf24] rounded-full" />

      {showWelcome ? (
        <motion.div
          key="welcome-view"
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98, y: -20 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-[360px] h-[700px] max-h-[90vh] bg-white rounded-[40px] shadow-2xl overflow-hidden relative flex flex-col"
        >
          {/* Top Half Purple */}
          <div className="flex-1 bg-[#a855f7] relative flex items-center justify-center overflow-hidden">
            {/* Abstract card illustration */}
            <div className="relative w-48 h-32 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 shadow-xl flex items-center justify-center -rotate-6 z-10">
              <div className="absolute top-4 left-4 w-8 h-5 bg-white/30 rounded-md" />
              <div className="absolute bottom-4 right-4 w-12 h-3 bg-white/30 rounded-full" />
              <div className="absolute bottom-4 right-20 w-6 h-3 bg-white/40 rounded-full" />
            </div>
            {/* Floating items */}
            <div className="absolute top-1/4 left-8 w-12 h-6 bg-[#34d399] rounded-lg -rotate-12 shadow-lg opacity-90" />
            <div className="absolute bottom-1/4 right-8 w-14 h-7 bg-[#34d399] rounded-lg rotate-12 shadow-lg opacity-90" />
            <div className="absolute top-1/3 right-12 w-6 h-6 bg-[#fbbf24] rounded-full shadow-lg flex items-center justify-center text-white font-bold text-[10px]">
              S
            </div>
            <div className="absolute bottom-1/3 left-12 w-5 h-5 bg-[#fbbf24] rounded-full shadow-lg flex items-center justify-center text-white font-bold text-[8px]">
              $
            </div>
          </div>

          {/* Bottom Half White */}
          <div className="h-[300px] bg-white px-6 py-8 flex flex-col items-center justify-center gap-6 text-center rounded-t-[30px] -mt-[24px] mb-0 relative z-20 shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)]">
            <div>
              <h2 className="text-[22px] font-bold text-slate-900 mb-3 leading-tight tracking-tight">
                Deal with your money,
                <br />
                Manage your life
              </h2>
              <p className="text-[11px] text-slate-400 px-4 leading-relaxed font-medium">
                The more your cash works for you to save life, the less you need
                to work for cash
              </p>
            </div>

            {/* Minimal Currency Selector */}
            <div className="w-[80%] max-w-[240px] relative mx-auto">
              <button
                type="button"
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="w-full bg-[#f4f4f5] rounded-xl px-4 py-2.5 flex items-center justify-center gap-3 text-slate-900 font-bold text-[11px] hover:bg-[#e4e4e7] transition-all tracking-wider"
              >
                <span>
                  {CURRENCY_DATA[selectedCurrency]?.symbol}{" "}
                  {CURRENCY_DATA[selectedCurrency]?.name}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              <AnimatePresence>
                {isCurrencyOpen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-30"
                      onClick={() => setIsCurrencyOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      className="absolute bottom-full mb-2 left-0 right-0 bg-white border border-slate-100 shadow-xl rounded-xl p-2 z-40 text-center"
                    >
                      <input
                        type="text"
                        placeholder="Search..."
                        value={currencySearch}
                        onChange={(e) => setCurrencySearch(e.target.value)}
                        className="w-full bg-slate-50 text-xs px-3 py-2 rounded-lg mb-2 outline-none focus:ring-1 focus:ring-[#a855f7] text-center"
                      />
                      <div className="max-h-36 overflow-y-auto custom-scrollbar flex flex-col gap-1">
                        {allCurrencies.map((curr) => (
                          <button
                            key={curr.code}
                            onClick={() => handleCurrencySelect(curr.code)}
                            className="flex items-center justify-center gap-2 text-center px-3 py-2 hover:bg-[#f4f4f5] rounded-lg text-xs font-bold text-slate-700"
                          >
                            <span className="text-sm">{curr.symbol}</span>{" "}
                            <span>{curr.name}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => setShowWelcome(false)}
              className="w-[80%] max-w-[240px] bg-[#a855f7] text-white rounded-full py-3.5 font-bold text-[15px] hover:bg-[#9333ea] transition-all shadow-[0_8px_20px_-6px_rgba(168,85,247,0.5)] active:scale-95"
            >
              Let's Start
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="login-view"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-[360px] h-[700px] max-h-[90vh] bg-white rounded-[40px] shadow-2xl overflow-y-auto custom-scrollbar relative flex flex-col p-8"
        >
          <div className="flex-1 flex flex-col">
            <h2 className="text-3xl font-bold text-slate-900 mb-1 tracking-tight">
              {isForgotPassword
                ? "Reset Password."
                : isSignUp
                ? "Register to continue."
                : "Login to continue."}
            </h2>
            <p className="text-[13px] text-slate-400 mb-8 font-medium">
              {isForgotPassword
                ? "We will send you a reset link"
                : isSignUp
                ? "Create a new account ✨"
                : "Welcome Back 🌟"}
            </p>

            {localError && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl mb-6 text-[11px] font-bold text-red-600 flex items-start gap-2">
                <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                <p>{localError.message}</p>
              </div>
            )}

            {isConfirmingMagicLink || emailSent ? (
              <div className="text-center space-y-4 py-8">
                <div className="w-16 h-16 bg-[#f3e8ff] rounded-full flex items-center justify-center mx-auto mb-2">
                  <Mail size={28} className="text-[#a855f7]" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Check your inbox
                </h3>
                <p className="text-xs text-slate-500 px-2">
                  We sent a secure link to {email}. Click it to continue.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEmailSent(false);
                    setIsConfirmingMagicLink(false);
                  }}
                  className="text-xs font-bold text-[#a855f7] mt-4 hover:underline"
                >
                  Go Back
                </button>
              </div>
            ) : (
              <form onSubmit={onEmailSubmit} className="space-y-4">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email, Username"
                  required
                  className="w-full bg-[#f4f4f5] rounded-xl px-4 py-3.5 text-slate-900 outline-none focus:ring-2 focus:ring-[#a855f7]/50 focus:bg-white border border-transparent focus:border-[#a855f7]/30 text-[13px] font-semibold placeholder:text-slate-400 transition-all"
                />

                {usePassword && !isForgotPassword && (
                  <div className="relative">
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setLocalError(null);
                      }}
                      placeholder="Password"
                      required
                      minLength={6}
                      className="w-full bg-[#f4f4f5] rounded-xl px-4 py-3.5 text-slate-900 outline-none focus:ring-2 focus:ring-[#a855f7]/50 focus:bg-white border border-transparent focus:border-[#a855f7]/30 text-[13px] font-semibold placeholder:text-slate-400 transition-all"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                      <Lock size={16} />
                    </div>
                  </div>
                )}

                {!isSignUp && !isForgotPassword && (
                  <div className="flex justify-start">
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setLocalError(null);
                      }}
                      className="text-[#a855f7] text-[11px] font-bold hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!!loading}
                  className="w-full bg-[#a855f7] text-white rounded-full py-3.5 font-bold text-[15px] shadow-[0_8px_20px_-6px_rgba(168,85,247,0.5)] hover:bg-[#9333ea] active:scale-95 transition-all mt-4 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : isForgotPassword ? (
                    "Send Reset Link"
                  ) : isSignUp ? (
                    "Register"
                  ) : (
                    "Login"
                  )}
                </button>

                {isForgotPassword && (
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(false)}
                    className="w-full text-center text-[11px] font-bold text-slate-400 mt-2 hover:text-slate-600"
                  >
                    Back to Login
                  </button>
                )}
              </form>
            )}

            {!isForgotPassword && !emailSent && !isConfirmingMagicLink && (
              <>
                <div className="flex items-center gap-3 my-8">
                  <div className="flex-1 h-px bg-slate-100"></div>
                  <span className="text-[11px] text-slate-400 font-semibold">
                    Or continue with
                  </span>
                  <div className="flex-1 h-px bg-slate-100"></div>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={!!loading}
                    className="w-full bg-white border border-slate-200 text-slate-700 rounded-full py-3 flex items-center justify-center gap-3 font-bold text-[13px] hover:bg-slate-50 transition-all active:scale-[0.98]"
                  >
                    {loading === "google" ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <img
                        src="https://www.google.com/favicon.ico"
                        alt="Google"
                        className="w-4 h-4"
                      />
                    )}
                    Continue with Google
                  </button>

                  <button
                    type="button"
                    onClick={() => enableLocalMode(true)}
                    className="w-full bg-white border border-slate-200 text-slate-700 rounded-full py-3 flex items-center justify-center gap-3 font-bold text-[13px] hover:bg-slate-50 transition-all active:scale-[0.98]"
                  >
                    <Database size={16} className="text-[#a855f7]" />
                    Offline / Guest User
                  </button>
                </div>

                <div className="mt-auto pt-8 text-center text-[12px] text-slate-500 font-medium">
                  {isSignUp ? "Already a member? " : "Not a member? "}
                  <button
                    onClick={() => {
                      setIsSignUp(!isSignUp);
                      setLocalError(null);
                    }}
                    className="text-[#a855f7] font-bold hover:underline"
                  >
                    {isSignUp ? "Login Now" : "Register Now"}
                  </button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
