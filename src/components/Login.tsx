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
  Cloud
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
    <div className="fixed inset-0 z-[200] bg-slate-950 flex flex-col font-sans overflow-hidden">
      {/* Header Section (35%) */}
      <div className="h-[35%] flex items-center justify-center relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 border-b border-white/5">
        {/* Ambient Gradient Flares */}
        <div className="absolute top-0 left-0 w-full h-full opacity-30 select-none pointer-events-none">
          <div className="absolute top-[-10%] left-[10%] w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-[-20%] right-[-10%] w-80 h-80 bg-teal-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
        </div>

        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-col items-center gap-4 relative z-10"
        >
          <div className="w-20 h-20 bg-white/5 backdrop-blur-md border border-white/15 rounded-[24px] shadow-2xl flex items-center justify-center transform hover:scale-105 transition-all duration-300">
             <ShieldCheck size={38} className="text-emerald-400 filter drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]" strokeWidth={2} />
          </div>
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <h1 className="text-white text-3xl font-extrabold tracking-tight">MyExpense</h1>
            <p className="text-emerald-400 font-bold uppercase tracking-[0.25em] text-[10px] mt-1.5 opacity-90">Fortress of Finance</p>
          </motion.div>
        </motion.div>
      </div>

      {/* Body Section */}
      <div className="flex-1 bg-white rounded-t-[36px] shadow-[0_-12px_40px_rgba(0,0,0,0.12)] overflow-y-auto relative z-20">
        <div className="max-w-md mx-auto p-8 space-y-8">
          
          {/* Currency Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-1">
              <Globe size={14} className="text-emerald-550 animate-spin-slow" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-550">Select Your Primary Currency</p>
            </div>
            
            <div className="relative">
              <button
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="w-full bg-slate-50/50 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-2xl p-4 flex items-center justify-between group transition-all"
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl filter drop-shadow-sm">{CURRENCY_DATA[selectedCurrency]?.flag}</span>
                  <div className="text-left">
                    <p className="text-sm font-bold text-slate-800">{CURRENCY_DATA[selectedCurrency]?.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{selectedCurrency} ({CURRENCY_DATA[selectedCurrency]?.symbol})</p>
                  </div>
                </div>
                <ChevronDown size={18} className={cn("text-slate-400 transition-transform duration-300", isCurrencyOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {isCurrencyOpen && (
                  <>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-[210] bg-slate-950/10 backdrop-blur-sm"
                      onClick={() => setIsCurrencyOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-100 shadow-2xl z-[220] py-3.5 max-h-[300px] flex flex-col"
                    >
                      <div className="px-5 pb-3 border-b border-slate-100">
                        <input
                          autoFocus
                          type="text"
                          placeholder="Search currency..."
                          value={currencySearch}
                          onChange={(e) => setCurrencySearch(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500/10"
                        />
                      </div>
                      <div className="overflow-y-auto custom-scrollbar flex-1">
                        {allCurrencies.map((curr) => (
                          <button
                            key={curr.code}
                            onClick={() => handleCurrencySelect(curr.code)}
                            className={cn(
                              "w-full px-5 py-3 flex items-center justify-between transition-colors",
                              selectedCurrency === curr.code ? "bg-emerald-50/50" : "hover:bg-slate-50"
                            )}
                          >
                            <div className="flex items-center gap-4">
                              <span className="text-xl">{curr.flag}</span>
                              <div className="text-left">
                                <p className="text-xs font-bold text-slate-800">{curr.name}</p>
                                <p className="text-[9px] text-slate-400 uppercase font-bold">{curr.code} ({curr.symbol})</p>
                              </div>
                            </div>
                            {selectedCurrency === curr.code && <Check size={14} className="text-emerald-600" />}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight leading-tight">My Expense Tracker</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Connect with your credentials</p>
          </div>

          {/* Auth Buttons */}
          <div className="space-y-4">
            <AnimatePresence mode="wait">
              {!isEmailView ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  {/* Google */}
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={!!loading}
                    className="w-full h-14 bg-[#4285F4] hover:bg-[#357ae8] text-white rounded-2xl flex items-center justify-center gap-4 shadow-md shadow-[#4285F4]/25 hover:shadow-lg active:scale-[0.99] transition-all duration-200 group cursor-pointer border border-[#4285F4]/30"
                  >
                    {loading === 'google' ? (
                      <Loader2 size={16} className="animate-spin text-white" />
                    ) : (
                      <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-sm shrink-0 transition-transform group-hover:scale-110">
                        <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4" />
                      </div>
                    )}
                    <span className="text-[11px] font-extrabold tracking-wider text-white uppercase">Connect with Google</span>
                  </button>

                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px bg-slate-100" />
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">or cloud backup link</span>
                    <div className="flex-1 h-px bg-slate-100" />
                  </div>

                  {/* Email Toggle */}
                  <button
                    onClick={() => setIsEmailView(true)}
                    className="w-full h-14 bg-slate-950 hover:bg-slate-900 text-white rounded-2xl flex items-center justify-center gap-4 shadow-md shadow-slate-950/10 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Mail size={18} className="text-emerald-400" />
                    <span className="text-[11px] font-extrabold tracking-wider uppercase">Sign In with Email</span>
                  </button>

                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px bg-slate-100" />
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">or offline access</span>
                    <div className="flex-1 h-px bg-slate-100" />
                  </div>

                  {/* Local Mode fallback */}
                  <button
                    onClick={() => enableLocalMode(true)}
                    className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl flex items-center justify-center gap-4 shadow-md shadow-amber-600/25 hover:shadow-lg active:scale-[0.99] transition-all duration-200 group cursor-pointer border border-amber-700/30"
                  >
                    <div className="w-7 h-7 bg-white/10 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
                      <Database size={16} className="text-amber-100" />
                    </div>
                    <span className="text-[11px] font-extrabold tracking-wider uppercase">Use Offline / Local Mode</span>
                  </button>

                  {/* Firebase Firestore Sync & Backup Console CARD */}
                  <div className="mt-8 bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4 text-left">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Cloud size={16} className="text-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Firestore Cloud Engine</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-slate-200 text-slate-700 border border-slate-300/30">
                        Secure Backup
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600 leading-relaxed space-y-2">
                      <p>💻 <strong>Direct Replication:</strong> Sync replicates transaction ledger blocks instantly into high-availability Firebase Cloud servers.</p>
                      <p>🔒 <strong>Zero Data Loss Protection:</strong> Automatic cloud back-ups are safeguarded by custom security rules, preventing sudden local browser cookie cache purges.</p>
                    </div>

                    {user ? (
                      <div className="pt-2 border-t border-slate-200 space-y-3">
                        <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                          <span>Logged Profile:</span>
                          <span className="text-slate-700 select-all font-mono normal-case">{user.email}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLoading('backup');
                            backupLocalDataToFirestore().finally(() => setLoading(null));
                          }}
                          disabled={!!loading}
                          className="w-full h-12 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-2xl flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer font-bold text-[10px] uppercase tracking-wider"
                        >
                          {loading === 'backup' ? (
                            <Loader2 size={14} className="animate-spin text-slate-500" />
                          ) : (
                            <Database size={14} />
                          )}
                          <span>Backup Local Ledger to Cloud Now</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-150 text-center">
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                          ★ Sign in above to activate secure multi-device replication
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  {isConfirmingMagicLink ? (
                    <form onSubmit={onConfirmMagicLinkSubmit} className="space-y-4">
                      <div className="text-center space-y-2 pb-2">
                        <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-indigo-100">
                          <Cloud size={20} className="text-indigo-650 animate-pulse" />
                        </div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Confirm Email Address</h4>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          Almost there! Enter your email address below to securely complete sign-in on this browser session.
                        </p>
                      </div>

                      <div className="relative group">
                        <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                        <input 
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Confirm your email address"
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500/40 rounded-2xl py-4 pl-14 pr-6 outline-none text-sm font-semibold transition-all text-slate-900"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={!!loading}
                        className="w-full h-14 bg-indigo-950 hover:bg-slate-900 text-white rounded-2xl flex items-center justify-center gap-4 shadow-md shadow-indigo-950/10 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        {loading === 'magic-confirm' ? (
                          <Loader2 size={18} className="animate-spin text-white" />
                        ) : (
                          <Check size={18} className="text-emerald-400" />
                        )}
                        <span className="text-[11px] font-extrabold tracking-wider uppercase">Verify & Sign In</span>
                      </button>

                      <button 
                        type="button"
                        onClick={() => setIsConfirmingMagicLink(false)}
                        className="w-full py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer"
                      >
                        Cancel Verification
                      </button>
                    </form>
                  ) : emailSent ? (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center space-y-6 py-4"
                    >
                      <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                        <Mail size={24} className="text-emerald-600 animate-bounce" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg font-bold text-slate-900">Sign-in Link Sent!</h3>
                        <p className="text-xs text-slate-500 leading-relaxed px-4">
                          We've sent a secure Sign-In link to <span className="text-emerald-600 font-semibold">{email}</span>. Please check your inbox and click the link to continue.
                        </p>
                      </div>
                      <button 
                        onClick={() => setEmailSent(false)}
                        className="w-full h-14 border border-slate-200 rounded-2xl flex items-center justify-center gap-4 text-[10px] font-bold tracking-widest text-slate-500 uppercase hover:border-slate-300 hover:text-slate-800 transition-all cursor-pointer"
                      >
                        Try another email
                      </button>
                    </motion.div>
                  ) : (
                    <form onSubmit={onEmailSubmit} className="space-y-4">
                      {/* Email Input */}
                      <div className="relative group">
                        <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                        <input 
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500/40 rounded-2xl py-4 pl-14 pr-6 outline-none text-sm font-semibold transition-all text-slate-900"
                        />
                      </div>

                      {/* Password Input (conditional) */}
                      {usePassword && !isForgotPassword && (
                        <div className="relative group">
                          <Lock size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                          <input 
                            type="password"
                            required
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setLocalError(null);
                            }}
                            placeholder="Your secure password (min 6 chars)"
                            minLength={6}
                            className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500/40 rounded-2xl py-4 pl-14 pr-6 outline-none text-sm font-semibold transition-all text-slate-900"
                          />
                        </div>
                      )}

                      {/* Display beautiful inline user validation warning block */}
                      {localError && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.98, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          className="p-4 bg-rose-50 border border-rose-100 rounded-2xl space-y-2 text-left"
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-sm select-none mt-0.5">⚠️</span>
                            <div className="flex-1">
                              <p className="text-[11px] font-bold text-rose-800 leading-normal">
                                {localError.message}
                              </p>
                            </div>
                          </div>
                          {localError.isUserNotFound && (
                            <div className="pt-2 border-t border-rose-200/50 flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsSignUp(true);
                                  setLocalError(null);
                                }}
                                className="text-[10px] font-black uppercase tracking-wider text-emerald-800 hover:text-emerald-900 transition-colors flex items-center gap-1.5 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-emerald-100 shadow-sm"
                              >
                                <span>Create account instead</span>
                                <span>→</span>
                              </button>
                            </div>
                          )}
                        </motion.div>
                      )}

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={!!loading}
                        className="w-full h-14 bg-slate-950 hover:bg-slate-900 text-white rounded-2xl flex items-center justify-center gap-4 shadow-md shadow-slate-950/10 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        {loading ? (
                          <Loader2 size={18} className="animate-spin text-white" />
                        ) : (
                          <Lock size={18} className="text-white" />
                        )}
                        <span className="text-[11px] font-extrabold tracking-wider uppercase">
                          {isForgotPassword 
                            ? 'Send Reset Instructions' 
                            : usePassword 
                              ? (isSignUp ? 'Create Secure Account' : 'Sign In') 
                              : 'Send Sign-in Link'}
                        </span>
                      </button>

                      {/* Toggles */}
                      <div className="pt-2 space-y-3 text-center">
                        {isForgotPassword ? (
                          <button
                            type="button"
                            onClick={() => {
                              setIsForgotPassword(false);
                              setLocalError(null);
                            }}
                            className="w-full text-xs text-emerald-600 hover:text-emerald-500 transition-colors font-bold"
                          >
                            Back to Sign In
                          </button>
                        ) : (
                          <>
                            {usePassword && (
                              <div className="flex flex-col gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsSignUp(!isSignUp);
                                    setLocalError(null);
                                  }}
                                  className="w-full text-xs text-emerald-600 hover:text-emerald-500 transition-colors font-bold"
                                >
                                  {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Create one"}
                                </button>
                                
                                {!isSignUp && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsForgotPassword(true);
                                      setLocalError(null);
                                    }}
                                    className="w-full text-[11px] text-slate-500 hover:text-slate-700 transition-colors font-medium underline"
                                  >
                                    Forgot your password?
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
                              className="w-full text-[10px] text-slate-400 hover:text-slate-600 font-bold uppercase tracking-wider pl-0 pr-0 transition-colors"
                            >
                              {usePassword ? "Prefer Passwordless Magic Link?" : "Prefer Login with Password?"}
                            </button>
                          </>
                        )}
                      </div>
                    </form>
                  )}
                  {!emailSent && (
                    <button 
                      onClick={() => setIsEmailView(false)}
                      className="w-full py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      Back to options
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="text-center pt-2">
            <p className="text-[9px] text-slate-400 font-medium leading-relaxed max-w-[240px] mx-auto">
              By continuing, you agree to our <span className="text-slate-750 underline font-semibold cursor-pointer hover:text-slate-900 transition-colors">Terms of Service</span> and <span className="text-slate-750 underline font-semibold cursor-pointer hover:text-slate-900 transition-colors">Privacy Policy</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
