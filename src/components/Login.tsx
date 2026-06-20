import React, { useState, useMemo } from 'react';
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
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn } from '../lib/utils';
import { CURRENCY_DATA } from '../lib/currencies';
import { auth } from '../lib/firebase';
import { isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';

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
    clearNotification
  } = useApp();

  const [localError, setLocalError] = useState<{ message: string; isUserNotFound: boolean } | null>(null);
  const [isConfirmingMagicLink, setIsConfirmingMagicLink] = useState(() => 
    isSignInWithEmailLink(auth, window.location.href) && !window.localStorage.getItem('emailForSignIn')
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [usePassword, setUsePassword] = useState(true);
  const [isEmailView, setIsEmailView] = useState(() => {
    // Enable email view directly if confirming email magic link
    return isSignInWithEmailLink(auth, window.location.href) && !window.localStorage.getItem('emailForSignIn');
  });
  const [emailSent, setEmailSent] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(settings.currency || 'USD');
  const [currencySearch, setCurrencySearch] = useState('');

  const allCurrencies = useMemo(() => {
    return Object.values(CURRENCY_DATA)
      .filter(curr => 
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
    setLoading('google');
    try {
      await signIn();
    } finally {
      setLoading(null);
    }
  };

  const onConfirmMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading('magic-confirm');
    try {
      await signInWithEmailLink(auth, email, window.location.href);
      window.localStorage.removeItem('emailForSignIn');
      addToast("Successfully completed magic link sign in!", "success", 4000, "Signed In");
      setIsConfirmingMagicLink(false);
    } catch (err: any) {
      addToast(err?.message || "Failed to confirm email link.", "error", 5000, "Verification Failed");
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
      setLoading('reset');
      try {
        await sendPasswordResetEmail(email);
        setIsForgotPassword(false);
        addToast("Instructions to reset your password have been dispatched.", "success", 5000, "Reset Dispatched");
      } catch (error) {
        // AppContext handles notifications
      } finally {
        setLoading(null);
      }
      return;
    }

    if (usePassword) {
      if (!password) return;
      setLoading('password');
      try {
        if (isSignUp) {
          await signUpWithPassword(email, password);
        } else {
          await signInWithPassword(email, password);
        }
      } catch (error: any) {
        const errCode = error?.code || '';
        const devMsg = error?.message || '';
        
        let friendlyMessage = "Sign-In authentication failed. Check your password or try again.";
        let isUserNotFound = false;

        if (
          errCode === 'auth/user-not-found' || 
          devMsg.includes('user-not-found') || 
          errCode === 'auth/invalid-credential' || 
          devMsg.includes('invalid-credential') || 
          devMsg.includes('INVALID_LOGIN_CREDENTIALS')
        ) {
          if (isSignUp) {
            friendlyMessage = "Failed to register. Please try a different email or check password constraints.";
          } else {
            friendlyMessage = "You are not a valid user! No account is associated with this email. Please create an account.";
            isUserNotFound = true;
          }
        } else {
          friendlyMessage = devMsg || "Authentication failed. Please verify credentials.";
        }

        setLocalError({
          message: friendlyMessage,
          isUserNotFound: isUserNotFound && !isSignUp
        });
        clearNotification();
      } finally {
        setLoading(null);
      }
    } else {
      setLoading('email');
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
    <div className="fixed inset-0 z-[200] bg-slate-950 flex items-center justify-center font-sans overflow-hidden p-4 md:p-6 select-none">
      {/* Immersive Futuristic Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Dynamic Glowing Accents */}
        <div className="absolute top-[-10%] left-[5%] w-[450px] h-[450px] bg-emerald-500/10 rounded-full blur-[110px] animate-pulse" />
        <div className="absolute bottom-[-15%] right-[5%] w-[550px] h-[550px] bg-[#7C4DFF]/10 rounded-full blur-[130px] animate-pulse delay-1000" />
        {/* High-Contrast background grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:18px_18px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_80%,transparent_100%)]" />
      </div>

      {/* Main Glassmorphic Panel Wrapper */}
      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="w-full max-w-xl bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl shadow-[0_30px_70px_rgba(0,0,0,0.8)] overflow-hidden relative z-10 flex flex-col max-h-[92vh] md:max-h-[85vh]"
      >
        {/* Glowing top line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 via-[#7C4DFF] to-[#7C4DFF] opacity-80" />

        {/* Content Container (Scrollable inside, cleanly padded) */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-10 space-y-6">
          
          {/* Logo & Headline */}
          <div className="flex flex-col items-center text-center space-y-3 pb-2">
            <div className="relative group select-none">
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="w-14 h-14 bg-gradient-to-b from-slate-800 to-slate-900 border border-white/15 rounded-2xl shadow-xl flex items-center justify-center cursor-pointer"
              >
                <ShieldCheck size={28} className="text-emerald-400 filter drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]" strokeWidth={1.8} />
              </motion.div>
              {/* Corner accent lights */}
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <h1 className="text-white text-2xl font-black tracking-tight leading-none bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-200">
                  MyExpense
                </h1>
                <Sparkles size={11} className="text-emerald-400 animate-pulse shrink-0" />
              </div>
              <p className="text-emerald-400/90 font-extrabold uppercase tracking-[0.25em] text-[8.5px]">
                FORTRESS OF FINANCE
              </p>
            </div>
          </div>

          {/* Primary Action Card View Structure */}
          <AnimatePresence mode="wait">
            {!isEmailView ? (
              <motion.div
                key="social-view"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                {/* Elite Currency Selection Segment */}
                <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Globe size={12} className="text-emerald-400 animate-spin-slow" />
                    <span className="text-[9.5px] font-black uppercase tracking-widest text-[#7C4DFF]">Primary Currency Environment</span>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                      className="w-full bg-slate-900/50 border border-white/10 hover:border-white/20 rounded-xl p-3 flex items-center justify-between group transition-all text-left text-white"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl filter drop-shadow-sm select-none">{CURRENCY_DATA[selectedCurrency]?.flag}</span>
                        <div>
                          <p className="text-xs font-black text-white">{CURRENCY_DATA[selectedCurrency]?.name}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{selectedCurrency} ({CURRENCY_DATA[selectedCurrency]?.symbol})</p>
                        </div>
                      </div>
                      <ChevronDown size={14} className={cn("text-slate-400 group-hover:text-white transition-transform duration-300", isCurrencyOpen && "rotate-180")} />
                    </button>

                    <AnimatePresence>
                      {isCurrencyOpen && (
                        <>
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[210] bg-slate-950/45 backdrop-blur-sm"
                            onClick={() => setIsCurrencyOpen(false)}
                          />
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.98 }}
                            className="absolute left-0 right-0 top-full mt-2 bg-slate-900 border border-white/10 rounded-xl shadow-2xl z-[220] py-2 max-h-[220px] flex flex-col"
                          >
                            <div className="px-3 pb-2 border-b border-white/5 mx-1">
                              <input
                                autoFocus
                                type="text"
                                placeholder="Search currency..."
                                value={currencySearch}
                                onChange={(e) => setCurrencySearch(e.target.value)}
                                className="w-full bg-slate-950/70 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-[#7C4DFF]/40"
                              />
                            </div>
                            <div className="overflow-y-auto custom-scrollbar flex-1 pt-1.5">
                              {allCurrencies.map((curr) => (
                                <button
                                  key={curr.code}
                                  type="button"
                                  onClick={() => handleCurrencySelect(curr.code)}
                                  className={cn(
                                    "w-full px-4 py-2.5 flex items-center justify-between transition-colors text-left",
                                    selectedCurrency === curr.code ? "bg-[#7C4DFF]/15" : "hover:bg-white/5"
                                  )}
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="text-lg">{curr.flag}</span>
                                    <div>
                                      <p className="text-xs font-black text-white">{curr.name}</p>
                                      <p className="text-[9px] text-zinc-400 font-bold uppercase">{curr.code} ({curr.symbol})</p>
                                    </div>
                                  </div>
                                  {selectedCurrency === curr.code && <Check size={12} className="text-emerald-400" />}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Secure Auth Actions */}
                <div className="space-y-3.5">
                  <div className="text-center">
                    <p className="text-[9.5px] font-black uppercase tracking-widest text-[#7C4DFF] mb-1">Authenticating Layers</p>
                  </div>

                  {/* Connect with Google */}
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={!!loading}
                    className="w-full h-12 bg-white hover:bg-slate-100 text-slate-950 font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg hover:shadow-white/5 active:scale-[0.98] transition-all flex items-center justify-center gap-3 border border-white/10 cursor-pointer"
                  >
                    {loading === 'google' ? (
                      <Loader2 size={14} className="animate-spin text-slate-950" />
                    ) : (
                      <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4 shrink-0" />
                    )}
                    <span>Connect via Google Shield</span>
                  </button>

                  <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 h-px bg-white/5" />
                    <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest">Enterprise Access</span>
                    <div className="flex-1 h-px bg-white/5" />
                  </div>

                  {/* Email Sign In */}
                  <button
                    type="button"
                    onClick={() => setIsEmailView(true)}
                    className="w-full h-12 bg-slate-950 hover:bg-slate-950/80 border border-white/10 hover:border-white/20 text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <Mail size={14} className="text-emerald-400" />
                    <span>Sign In with Email Vault</span>
                  </button>

                  <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 h-px bg-white/5" />
                    <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest">Localized Access</span>
                    <div className="flex-1 h-px bg-white/5" />
                  </div>

                  {/* Offline Mode block */}
                  <button
                    type="button"
                    onClick={() => enableLocalMode(true)}
                    className="w-full h-12 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <Database size={14} className="text-slate-950" />
                    <span>Launch Offline Sandbox Session</span>
                  </button>
                </div>

                {/* Firestore Cloud backup ledger state CARD */}
                <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4.5 space-y-3.5 text-left relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-white">
                      <Cloud size={14} className="text-emerald-400 animate-pulse" />
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#7C4DFF]">Firestore Cloud Architecture</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Sync Enabled
                    </span>
                  </div>

                  <div className="text-[10px] text-slate-400 font-semibold leading-relaxed space-y-1.5">
                    <p>✓ <strong>Redundant Safeguards:</strong> Ledger revisions replicate immediately into high-integrity cloud storage.</p>
                    <p>✓ <strong>Session Synchronization:</strong> Seamless access transitions securely across your personal device array.</p>
                  </div>

                  {user ? (
                    <div className="pt-2.5 border-t border-white/5 space-y-2.5">
                      <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                        <span>Profile:</span>
                        <span className="text-emerald-400 select-all font-mono normal-case truncate max-w-[170px]">{user.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLoading('backup');
                          backupLocalDataToFirestore().finally(() => setLoading(null));
                        }}
                        disabled={!!loading}
                        className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white border border-white/10 hover:border-white/20 rounded-xl flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer font-black text-[9px] uppercase tracking-widest"
                      >
                        {loading === 'backup' ? (
                          <Loader2 size={12} className="animate-spin text-slate-400" />
                        ) : (
                          <Database size={12} className="text-emerald-400" />
                        )}
                        <span>Enforce Manual Cloud Backup Now</span>
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2.5 border-t border-white/5 text-center">
                      <p className="text-[8.5px] text-slate-500 font-extrabold uppercase tracking-widest">
                        ★ Link credentials to deploy bulletproof backups
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="email-view"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.3 }}
                className="space-y-4"
              >
                {/* Back button */}
                <div className="flex justify-start">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsEmailView(false);
                      setLocalError(null);
                    }}
                    className="flex items-center gap-1.5 text-[9.5px] font-black uppercase text-slate-400 hover:text-white transition-colors tracking-widest cursor-pointer"
                  >
                    <ChevronLeft size={12} />
                    <span>Back to Portal Options</span>
                  </button>
                </div>

                {isConfirmingMagicLink ? (
                  <form onSubmit={onConfirmMagicLinkSubmit} className="space-y-4">
                    <div className="text-center space-y-2 pb-2">
                      <div className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mx-auto mb-2 shadow-inner">
                        <Cloud size={16} className="text-[#7C4DFF] animate-pulse" />
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-white">Email Handshake Check</h4>
                      <p className="text-[10.5px] text-slate-400 leading-normal font-semibold">
                        Enter your secure email address below to confirm link parameters on this device.
                      </p>
                    </div>

                    <div className="relative group">
                      <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-400 transition-colors" />
                      <input 
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Confirm your secure email"
                        className="w-full bg-slate-950/60 border border-white/10 focus:border-[#7C4DFF]/40 rounded-xl py-3 pl-11 pr-4 outline-none text-xs font-semibold transition-all text-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!!loading}
                      className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-all cursor-pointer font-black text-[10px] uppercase tracking-widest"
                    >
                      {loading === 'magic-confirm' ? (
                        <Loader2 size={14} className="animate-spin text-slate-950" />
                      ) : (
                        <Check size={14} strokeWidth={2.5} />
                      )}
                      <span>Infiltrate Security Link</span>
                    </button>

                    <button 
                      type="button"
                      onClick={() => setIsConfirmingMagicLink(false)}
                      className="w-full text-center text-[9px] font-black text-slate-500 uppercase tracking-widest hover:text-slate-400 transition-colors cursor-pointer"
                    >
                      Revoke Handshake
                    </button>
                  </form>
                ) : emailSent ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center space-y-5 py-4"
                  >
                    <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-2 animate-bounce">
                      <Mail size={22} className="text-emerald-400" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-black text-white">Encryption Key Dispatched</h3>
                      <p className="text-[10.5px] text-slate-400 leading-relaxed font-semibold px-4">
                        We sent a secure validation token link to <span className="text-emerald-400 font-bold underline select-all">{email}</span>. Click the incoming link to bind your console session.
                      </p>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setEmailSent(false)}
                      className="w-full h-11 border border-white/10 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold tracking-widest text-[#7C4DFF] uppercase hover:bg-white/5 transition-all cursor-pointer"
                    >
                      Dispatch To Alternate Email
                    </button>
                  </motion.div>
                ) : (
                  <form onSubmit={onEmailSubmit} className="space-y-4">
                    {/* Mode Information Indicator */}
                    <div className="bg-[#7C4DFF]/10 border border-[#7C4DFF]/20 rounded-xl p-3 flex items-start gap-2.5">
                      <Info size={14} className="text-[#7C4DFF] shrink-0 mt-0.5" />
                      <p className="text-[10px] text-slate-300 leading-normal font-semibold">
                        {isForgotPassword 
                          ? "Password Reset Engine will transmit instructions to reset the security passkey."
                          : usePassword 
                            ? isSignUp 
                              ? "Authorize credentials now to instantiate a new cloud-replicated financial profile."
                              : "Submit your security credentials below to enter the Fortress ledger interface."
                            : "A secure credentials link will drop silently in your electronic inbox."}
                      </p>
                    </div>

                    {/* Email Input */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase tracking-wider text-[#7C4DFF] ml-1">E-Mail Address</label>
                      <div className="relative group">
                        <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7C4DFF] group-focus-within:text-emerald-400 transition-colors" />
                        <input 
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="agent@fortress.finance"
                          className="w-full bg-slate-950 border border-white/10 focus:border-emerald-500/40 rounded-xl py-3 pl-11 pr-4 outline-none text-xs font-semibold text-white placeholder-slate-600 transition-all focus:ring-1 focus:ring-emerald-500/10"
                        />
                      </div>
                    </div>

                    {/* Password Input (conditional) */}
                    {usePassword && !isForgotPassword && (
                      <div className="space-y-1 animate-fadeIn">
                        <label className="text-[9px] font-black uppercase tracking-wider text-[#7C4DFF] ml-1">Security Code / Passkey</label>
                        <div className="relative group">
                          <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7C4DFF] group-focus-within:text-emerald-400 transition-colors" />
                          <input 
                            type="password"
                            required
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setLocalError(null);
                            }}
                            placeholder="••••••••"
                            minLength={6}
                            className="w-full bg-slate-950 border border-white/10 focus:border-emerald-500/40 rounded-xl py-3 pl-11 pr-4 outline-none text-xs font-semibold text-white transition-all focus:ring-1 focus:ring-emerald-500/10"
                          />
                        </div>
                      </div>
                    )}

                    {/* Display beautiful inline user validation warning block */}
                    {localError && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.98, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-2 text-left"
                      >
                        <div className="flex items-start gap-2.5">
                          <ShieldAlert size={14} className="text-rose-450 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-[10.5px] font-bold text-rose-300 leading-normal">
                              {localError.message}
                            </p>
                          </div>
                        </div>
                        {localError.isUserNotFound && (
                          <div className="pt-2 border-t border-rose-500/10 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setIsSignUp(true);
                                setLocalError(null);
                              }}
                              className="text-[9px] font-black uppercase tracking-wider text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1 cursor-pointer bg-slate-900 border border-white/5 py-1 px-2.5 rounded-lg"
                            >
                              <span>Create account instead</span>
                              <ArrowRight size={10} />
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={!!loading}
                      className="w-full h-11 bg-gradient-to-r from-[#7C4DFF] to-indigo-600 hover:from-indigo-600 hover:to-[#7C4DFF] text-white rounded-xl flex items-center justify-center gap-2 shadow-lg hover:shadow-indigo-500/10 active:scale-[0.98] transition-all cursor-pointer font-black text-[10px] uppercase tracking-widest mt-1"
                    >
                      {loading ? (
                        <Loader2 size={14} className="animate-spin text-white" />
                      ) : (
                        <Lock size={12} className="text-emerald-400" />
                      )}
                      <span>
                        {isForgotPassword 
                          ? 'Request Bypass Coordinates' 
                          : usePassword 
                            ? (isSignUp ? 'Generate Cloud Creds' : 'Confirm Auth clearance') 
                            : 'Transmit Access Link'}
                      </span>
                    </button>

                    {/* Navigation Options inside Form */}
                    <div className="pt-2.5 space-y-2.5 text-center">
                      {isForgotPassword ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsForgotPassword(false);
                            setLocalError(null);
                          }}
                          className="w-full text-[10px] text-emerald-400 hover:text-emerald-300 transition-colors font-black uppercase tracking-wider cursor-pointer"
                        >
                          Cancel Handshake Request
                        </button>
                      ) : (
                        <>
                          {usePassword && (
                            <div className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsSignUp(!isSignUp);
                                  setLocalError(null);
                                }}
                                className="w-full text-[10.5px] text-emerald-450 hover:text-emerald-350 transition-colors font-black uppercase tracking-wide cursor-pointer"
                              >
                                {isSignUp ? "Already have a key? Clear into Sign In" : "Register a new Secure Account"}
                              </button>
                              
                              {!isSignUp && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsForgotPassword(true);
                                    setLocalError(null);
                                  }}
                                  className="w-full text-[9px] text-slate-500 hover:text-slate-400 transition-colors font-bold uppercase tracking-wider underline cursor-pointer"
                                >
                                  Forgot your master password?
                                </button>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setUsePassword(!usePassword);
                              setPassword('');
                              setLocalError(null);
                            }}
                            className="w-full text-[8.5px] text-slate-500 hover:text-slate-400 font-extrabold uppercase tracking-widest transition-colors cursor-pointer"
                          >
                            {usePassword ? "Request Passwordless Access Token" : "Validate via Custom Passkey?"}
                          </button>
                        </>
                      )}
                    </div>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Agreement Disclaimer */}
          <div className="text-center pt-2 select-none">
            <p className="text-[8.5px] text-slate-500 font-semibold leading-relaxed max-w-[280px] mx-auto">
              By launching Fortress environments, you agree to our <span className="text-slate-400 underline font-bold cursor-pointer hover:text-white transition-colors">Security Rules</span> and <span className="text-slate-400 underline font-bold cursor-pointer hover:text-white transition-colors">Data Privacy Mandates</span>.
            </p>
          </div>

        </div>
      </motion.div>
    </div>
  );
}
