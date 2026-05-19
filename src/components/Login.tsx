import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  Mail, 
  ChevronDown, 
  Check,
  Globe,
  Loader2,
  Lock,
  Apple
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn } from '../lib/utils';
import { CURRENCY_DATA } from '../lib/currencies';

export function Login() {
  const { signIn, signInWithFacebook, signInWithApple, signInWithEmail, updateSettings, settings } = useApp();
  const [email, setEmail] = useState('');
  const [isEmailView, setIsEmailView] = useState(false);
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

  const onAppleSignIn = async () => {
    setLoading('apple');
    try {
      await signInWithApple();
    } finally {
      setLoading(null);
    }
  };

  const onEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading('email');
    try {
      await signInWithEmail(email);
    } finally {
      setLoading(null);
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
                  <div className="grid grid-cols-1 gap-3">
                    {/* Google */}
                    <button
                      onClick={onGoogleSignIn}
                      disabled={!!loading}
                      className="w-full h-14 bg-white border-2 border-surface-100 rounded-full flex items-center justify-center gap-4 shadow-sm hover:shadow-md active:scale-[0.98] transition-all group"
                    >
                      {loading === 'google' ? (
                        <Loader2 size={18} className="animate-spin text-surface-400" />
                      ) : (
                        <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                      )}
                      <span className="text-[10px] font-black tracking-widest text-[#4285F4] uppercase">Connect with Google</span>
                    </button>

                    {/* Facebook */}
                    <button
                      onClick={onFacebookSignIn}
                      disabled={!!loading}
                      className="w-full h-14 bg-[#1877F2] rounded-full flex items-center justify-center gap-4 shadow-lg shadow-[#1877F2]/20 active:scale-[0.98] transition-all"
                    >
                      {loading === 'facebook' ? (
                        <Loader2 size={18} className="animate-spin text-white" />
                      ) : (
                        <div className="w-6 h-6 bg-white rounded-md flex items-center justify-center">
                          <span className="text-[#1877F2] font-black text-lg">f</span>
                        </div>
                      )}
                      <span className="text-[10px] font-black tracking-widest text-white uppercase">Connect with Facebook</span>
                    </button>

                    {/* Apple */}
                    <button
                      onClick={onAppleSignIn}
                      disabled={!!loading}
                      className="w-full h-14 bg-black rounded-full flex items-center justify-center gap-4 shadow-lg shadow-black/20 active:scale-[0.98] transition-all"
                    >
                      {loading === 'apple' ? (
                        <Loader2 size={18} className="animate-spin text-white" />
                      ) : (
                        <Apple size={20} className="text-white" fill="white" />
                      )}
                      <span className="text-[10px] font-black tracking-widest text-white uppercase">Connect with Apple</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px bg-surface-100" />
                    <span className="text-[9px] font-black text-surface-200 uppercase tracking-widest">or</span>
                    <div className="flex-1 h-px bg-surface-100" />
                  </div>

                  {/* Email Toggle */}
                  <button
                    onClick={() => setIsEmailView(true)}
                    className="w-full h-14 bg-emerald-600 rounded-full flex items-center justify-center gap-4 shadow-xl shadow-emerald-600/20 active:scale-[0.98] transition-all"
                  >
                    <Mail size={20} className="text-white" />
                    <span className="text-[10px] font-black tracking-widest text-white uppercase">Sign in using Email</span>
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <form onSubmit={onEmailSignIn} className="space-y-4">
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
                    <button
                      type="submit"
                      disabled={!!loading}
                      className="w-full h-14 bg-emerald-600 rounded-full flex items-center justify-center gap-4 shadow-xl shadow-emerald-600/20 active:scale-[0.98] transition-all"
                    >
                      {loading === 'email' ? <Loader2 size={18} className="animate-spin text-white" /> : <Lock size={18} className="text-white" />}
                      <span className="text-[10px] font-black tracking-widest text-white uppercase">Get Magic Link</span>
                    </button>
                  </form>
                  <button 
                    onClick={() => setIsEmailView(false)}
                    className="w-full py-2 text-[9px] font-black text-surface-400 uppercase tracking-widest hover:text-emerald-600 transition-colors"
                  >
                    Back to options
                  </button>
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
