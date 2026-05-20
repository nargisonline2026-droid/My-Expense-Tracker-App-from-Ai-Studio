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

export function Login() {
  const { 
    signIn, 
    signInWithFacebook, 
    signInWithEmail, 
    signInWithPassword, 
    signUpWithPassword, 
    updateSettings, 
    settings, 
    enableLocalMode,
    user,
    backupLocalDataToFirestore
  } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [usePassword, setUsePassword] = useState(true);
  const [isEmailView, setIsEmailView] = useState(false);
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

  const onFacebookSignIn = async () => {
    setLoading('facebook');
    try {
      await signInWithFacebook();
    } finally {
      setLoading(null);
    }
  };



  const onEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    if (usePassword) {
      if (!password) return;
      setLoading('password');
      try {
        if (isSignUp) {
          await signUpWithPassword(email, password);
        } else {
          await signInWithPassword(email, password);
        }
      } catch (error) {
        // AppContext handles notifications
      } finally {
        setLoading(null);
      }
    } else {
      setLoading('email');
      try {
        await signInWithEmail(email);
        setEmailSent(true);
      } finally {
        setLoading(null);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-emerald-600 flex flex-col font-sans overflow-hidden">
      {/* Header Section (35%) */}
      <div className="h-[35%] flex items-center justify-center relative overflow-hidden">
        {/* Abstract Background Shapes */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10">
          <div className="absolute top-10 left-10 w-32 h-32 bg-white rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-10 right-10 w-64 h-64 bg-white rounded-full blur-3xl animate-pulse delay-700" />
        </div>

        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-col items-center gap-4 relative z-10"
        >
          <div className="w-24 h-24 bg-white rounded-[28px] shadow-2xl flex items-center justify-center transform rotate-3 hover:rotate-0 transition-transform duration-500">
             <ShieldCheck size={48} className="text-emerald-600" strokeWidth={2.5} />
          </div>
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <h1 className="text-white text-3xl font-black tracking-tight">MyExpense</h1>
            <p className="text-white/70 text-[10px] font-bold uppercase tracking-[0.3em] mt-1">Fortress of Finance</p>
          </motion.div>
        </motion.div>
      </div>

      {/* Body Section */}
      <div className="flex-1 bg-white rounded-t-[48px] shadow-2xl overflow-y-auto relative z-20">
        <div className="max-w-md mx-auto p-10 space-y-8">
          
          {/* Currency Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-emerald-600 mb-1">
              <Globe size={14} className="animate-spin-slow" />
              <p className="text-[10px] font-black uppercase tracking-widest">Select Your Primary Currency</p>
            </div>
            
            <div className="relative">
              <button
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="w-full bg-surface-50 border-2 border-surface-100 rounded-3xl p-4 flex items-center justify-between group hover:border-emerald-500/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <span className="text-3xl filter drop-shadow-sm">{CURRENCY_DATA[selectedCurrency]?.flag}</span>
                  <div className="text-left">
                    <p className="text-sm font-black text-surface-900">{CURRENCY_DATA[selectedCurrency]?.name}</p>
                    <p className="text-[10px] text-surface-400 font-bold uppercase tracking-wider">{selectedCurrency} ({CURRENCY_DATA[selectedCurrency]?.symbol})</p>
                  </div>
                </div>
                <ChevronDown size={20} className={cn("text-surface-300 transition-transform duration-300", isCurrencyOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {isCurrencyOpen && (
                  <>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-[210] bg-surface-900/5 backdrop-blur-sm"
                      onClick={() => setIsCurrencyOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute left-0 right-0 top-full mt-2 bg-white rounded-[32px] border border-surface-200 shadow-2xl z-[220] py-4 max-h-[300px] flex flex-col"
                    >
                      <div className="px-6 pb-4 border-b border-surface-50">
                        <input
                          autoFocus
                          type="text"
                          placeholder="Search currency..."
                          value={currencySearch}
                          onChange={(e) => setCurrencySearch(e.target.value)}
                          className="w-full bg-surface-50 border-none rounded-xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                      <div className="overflow-y-auto custom-scrollbar flex-1">
                        {allCurrencies.map((curr) => (
                          <button
                            key={curr.code}
                            onClick={() => handleCurrencySelect(curr.code)}
                            className={cn(
                              "w-full px-6 py-4 flex items-center justify-between transition-colors",
                              selectedCurrency === curr.code ? "bg-emerald-50" : "hover:bg-surface-50"
                            )}
                          >
                            <div className="flex items-center gap-4">
                              <span className="text-xl">{curr.flag}</span>
                              <div className="text-left">
                                <p className="text-xs font-bold text-surface-900">{curr.name}</p>
                                <p className="text-[9px] text-surface-400 uppercase font-black">{curr.code} ({curr.symbol})</p>
                              </div>
                            </div>
                            {selectedCurrency === curr.code && <Check size={16} className="text-emerald-600" />}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="text-center space-y-1">
            <h2 className="text-lg font-black text-surface-900 tracking-tight leading-tight">Sign in or create a secure account</h2>
            <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest">Connect with your favorite platform</p>
          </div>

          {/* Auth Buttons */}
          <div className="space-y-3">
            <AnimatePresence mode="wait">
              {!isEmailView ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-2 gap-3">
                    {/* Google */}
                    <button
                      type="button"
                      onClick={onGoogleSignIn}
                      disabled={!!loading}
                      className="h-14 bg-white border-2 border-surface-100 rounded-full flex items-center justify-center gap-2.5 shadow-sm hover:shadow-md active:scale-[0.98] transition-all group cursor-pointer"
                    >
                      {loading === 'google' ? (
                        <Loader2 size={16} className="animate-spin text-surface-400" />
                      ) : (
                        <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4" />
                      )}
                      <span className="text-[9px] font-black tracking-wider text-[#4285F4] uppercase">Google</span>
                    </button>

                    {/* Facebook */}
                    <button
                      type="button"
                      onClick={onFacebookSignIn}
                      disabled={!!loading}
                      className="h-14 bg-[#1877F2]/5 border-2 border-[#1877F2]/15 hover:bg-[#1877F2]/10 rounded-full flex items-center justify-center gap-2.5 shadow-sm hover:shadow-md active:scale-[0.98] transition-all group cursor-pointer"
                    >
                      {loading === 'facebook' ? (
                        <Loader2 size={16} className="animate-spin text-surface-400" />
                      ) : (
                        <svg className="w-4 h-4 fill-[#1877F2]" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                      )}
                      <span className="text-[9px] font-black tracking-wider text-[#1877F2] uppercase">Facebook</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px bg-surface-100" />
                    <span className="text-[9px] font-black text-surface-200 uppercase tracking-widest">or connect via mail</span>
                    <div className="flex-1 h-px bg-surface-100" />
                  </div>

                  {/* Email Toggle */}
                  <button
                    onClick={() => setIsEmailView(true)}
                    className="w-full h-14 bg-emerald-600 rounded-full flex items-center justify-center gap-4 shadow-xl shadow-emerald-600/20 active:scale-[0.98] transition-all"
                  >
                    <Mail size={20} className="text-white" />
                    <span className="text-[10px] font-black tracking-widest text-white uppercase">Sign In with Email</span>
                  </button>

                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px bg-surface-100" />
                    <span className="text-[9px] font-black text-surface-200 uppercase tracking-widest">or bypass login</span>
                    <div className="flex-1 h-px bg-surface-100" />
                  </div>

                  {/* Local Mode fallback */}
                  <button
                    onClick={() => enableLocalMode(true)}
                    className="w-full h-14 bg-amber-500 hover:bg-amber-600 rounded-full flex items-center justify-center gap-4 shadow-xl shadow-amber-500/20 active:scale-[0.98] transition-all"
                  >
                    <Database size={20} className="text-white" />
                    <span className="text-[10px] font-black tracking-widest text-white uppercase">Use Offline / Local Mode</span>
                  </button>

                  {/* Firebase Firestore Sync & Backup Console CARD */}
                  <div className="mt-8 bg-emerald-50/70 border-2 border-emerald-100/50 rounded-3xl p-6 space-y-4 text-left">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-900">
                        <Cloud size={16} className="text-emerald-600 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Firestore Cloud Engine</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200/50">
                        Secure Backup Enabled
                      </span>
                    </div>

                    <div className="text-[11px] text-emerald-950/80 leading-relaxed font-semibold space-y-1.5">
                      <p>💻 <strong className="text-emerald-950">Direct Replication:</strong> Sync replicates transaction ledger blocks instantly into high-availability Firebase Cloud servers.</p>
                      <p>🔒 <strong className="text-emerald-950">Zero Data Loss Protection:</strong> Automatic cloud back-ups are safeguarded by custom security rules, preventing sudden local browser cookie cache purges.</p>
                    </div>

                    {user ? (
                      <div className="pt-2 border-t border-emerald-200/40 space-y-3">
                        <div className="flex justify-between items-center text-[10px] text-emerald-800 font-bold uppercase tracking-wider">
                          <span>Logged Profile:</span>
                          <span className="text-emerald-900 select-all font-mono normal-case">{user.email}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLoading('backup');
                            backupLocalDataToFirestore().finally(() => setLoading(null));
                          }}
                          disabled={!!loading}
                          className="w-full h-12 bg-white hover:bg-emerald-50 text-emerald-700 border-2 border-emerald-200/60 rounded-full flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer font-black text-[10px] uppercase tracking-wider"
                        >
                          {loading === 'backup' ? (
                            <Loader2 size={14} className="animate-spin text-emerald-600" />
                          ) : (
                            <Database size={14} />
                          )}
                          <span>Backup Local Ledger to Cloud Now</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-emerald-200/40 text-center">
                        <p className="text-[9px] text-emerald-700 font-black uppercase tracking-wider">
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
                  {emailSent ? (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center space-y-6 py-4"
                    >
                      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Mail size={32} className="text-emerald-600 animate-bounce" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-black text-surface-900">Sign-in Link Sent!</h3>
                        <p className="text-xs text-surface-500 font-bold leading-relaxed px-4">
                          We've sent a secure Sign-In link to <span className="text-emerald-600">{email}</span>. Please check your inbox and click the link to continue.
                        </p>
                      </div>
                      <button 
                        onClick={() => setEmailSent(false)}
                        className="w-full h-14 border-2 border-surface-100 rounded-full flex items-center justify-center gap-4 text-[10px] font-black tracking-widest text-surface-400 uppercase hover:border-emerald-500/30 hover:text-emerald-600 transition-all"
                      >
                        Try another email
                      </button>
                    </motion.div>
                  ) : (
                    <form onSubmit={onEmailSubmit} className="space-y-4">
                      {/* Email Input */}
                      <div className="relative group">
                        <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-emerald-600 transition-colors" />
                        <input 
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="w-full bg-surface-50 border-2 border-surface-100 focus:border-emerald-500/30 rounded-3xl py-5 pl-14 pr-6 outline-none text-sm font-bold transition-all"
                        />
                      </div>

                      {/* Password Input (conditional) */}
                      {usePassword && (
                        <div className="relative group">
                          <Lock size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-emerald-600 transition-colors" />
                          <input 
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Your secure password (min 6 chars)"
                            minLength={6}
                            className="w-full bg-surface-50 border-2 border-surface-100 focus:border-emerald-500/30 rounded-3xl py-5 pl-14 pr-6 outline-none text-sm font-bold transition-all"
                          />
                        </div>
                      )}

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={!!loading}
                        className="w-full h-14 bg-emerald-600 rounded-full flex items-center justify-center gap-4 shadow-xl shadow-emerald-600/20 active:scale-[0.98] transition-all"
                      >
                        {loading ? (
                          <Loader2 size={18} className="animate-spin text-white" />
                        ) : (
                          <Lock size={18} className="text-white" />
                        )}
                        <span className="text-[10px] font-black tracking-widest text-white uppercase">
                          {usePassword ? (isSignUp ? 'Create Secure Account' : 'Sign In') : 'Send Sign-in Link'}
                        </span>
                      </button>

                      {/* Toggles */}
                      <div className="pt-2 space-y-3 text-center">
                        {usePassword && (
                          <button
                            type="button"
                            onClick={() => setIsSignUp(!isSignUp)}
                            className="w-full text-xs text-emerald-600 hover:underline font-bold"
                          >
                            {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Create one"}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setUsePassword(!usePassword);
                            setPassword('');
                          }}
                          className="w-full text-[10px] text-surface-400 hover:text-emerald-600 font-bold uppercase tracking-wider pl-0 pr-0"
                        >
                          {usePassword ? "Prefer Passwordless Magic Link?" : "Prefer Login with Password?"}
                        </button>
                      </div>
                    </form>
                  )}
                  {!emailSent && (
                    <button 
                      onClick={() => setIsEmailView(false)}
                      className="w-full py-2 text-[9px] font-black text-surface-400 uppercase tracking-widest hover:text-emerald-600 transition-colors"
                    >
                      Back to options
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="text-center pt-4">
            <p className="text-[9px] text-surface-400 font-medium leading-relaxed max-w-[240px] mx-auto italic">
              By continuing, you agree to our <span className="text-surface-900 underline font-bold not-italic cursor-pointer">Terms of Service</span> and <span className="text-surface-900 underline font-bold not-italic cursor-pointer">Privacy Policy</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
