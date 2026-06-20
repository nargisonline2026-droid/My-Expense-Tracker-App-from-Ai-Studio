import React, { useState, useEffect } from 'react';
import { Shield, Sparkles, Loader2, Database, ShieldAlert, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SplashProps {
  showBypass: boolean;
  onSkipLocal: () => void;
}

const SPLASH_STATUS_MESSAGES = [
  "Initializing premium ledger core...",
  "Authenticating with decentralized vault...",
  "Formulating financial balance matrices...",
  "Verifying multi-device synchronization integrity...",
  "Loading localized caching modules...",
  "Shoring up Fortress database encryption..."
];

export function Splash({ showBypass, onSkipLocal }: SplashProps) {
  const [statusIdx, setStatusIdx] = useState(0);
  const [progress, setProgress] = useState(4);

  // Rotate through professional financial status messages
  useEffect(() => {
    const statusInterval = setInterval(() => {
      setStatusIdx((prev) => (prev + 1) % SPLASH_STATUS_MESSAGES.length);
    }, 1200);

    // Simulate progress behavior to reassure the user
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) return prev;
        const jump = Math.floor(Math.random() * 8) + 3;
        return Math.min(prev + jump, 94);
      });
    }, 400);

    return () => {
      clearInterval(statusInterval);
      clearInterval(progressInterval);
    };
  }, []);

  return (
    <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center font-sans overflow-hidden relative select-none">
      {/* Background Ambient Decorative Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-[#7C4DFF]/10 rounded-full blur-[140px] animate-pulse delay-1000" />
        {/* Subtle grid pattern overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      </div>

      <div className="relative z-10 flex flex-col items-center max-w-lg w-full">
        {/* Main Glowing Brand Insignia */}
        <div className="relative mb-10">
          {/* Animated pulsing outer glass rings */}
          <motion.div 
            animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.4, 0.15] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-[-20px] rounded-[36px] bg-[#7C4DFF]/15 blur-md"
          />
          <motion.div 
            animate={{ scale: [1, 1.08, 1], opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            className="absolute inset-[-10px] rounded-[30px] border border-emerald-500/25"
          />

          {/* Central Logo Container */}
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="w-24 h-24 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/15 rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-center relative group"
          >
            <Shield size={44} className="text-emerald-400 filter drop-shadow-[0_0_15px_rgba(52,211,153,0.4)]" strokeWidth={1.5} />
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              className="absolute inset-2 border-2 border-dashed border-[#7C4DFF]/40 rounded-[20px] pointer-events-none"
            />
            {/* Corner glowing nodes */}
            <span className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-indigo-400" />
          </motion.div>
        </div>

        {/* Typing Headings */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="space-y-2 mb-10"
        >
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-white text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-300">
              MyExpense
            </h1>
            <Sparkles size={16} className="text-emerald-400 animate-pulse shrink-0" />
          </div>
          <p className="text-emerald-400 font-extrabold uppercase tracking-[0.3em] text-[10px]">
            FORTRESS OF FINANCE
          </p>
        </motion.div>

        {/* Progress & Dynamic Status Bar */}
        <div className="w-full max-w-xs space-y-4 px-4">
          <div className="relative h-1 w-full bg-white/5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: '0%' }}
              animate={{ width: `${progress}%` }}
              transition={{ ease: "easeInOut" }}
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-emerald-500 to-indigo-500 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.6)]"
            />
          </div>

          <div className="h-5 flex items-center justify-center gap-2">
            <Loader2 size={12} className="animate-spin text-emerald-400 shrink-0" />
            <AnimatePresence mode="wait">
              <motion.span
                key={statusIdx}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="text-xs text-slate-400 font-bold"
              >
                {SPLASH_STATUS_MESSAGES[statusIdx]}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Elegant Bypass Offline Sandbox Block */}
        <AnimatePresence>
          {showBypass && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-14 max-w-sm w-full px-4"
            >
              <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl" />
                <div className="flex items-start gap-3 text-left">
                  <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-500 shrink-0 mt-0.5 animate-pulse">
                    <Key size={14} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-black uppercase text-amber-400 tracking-wider">Cloud Cooldown / Sandbox Mode</h4>
                    <p className="text-[10.5px] text-slate-400 leading-normal font-semibold">
                      Direct cloud synchronization is slow or unreachable on your current network context. You can transition safely into local sandboxed mode.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onSkipLocal}
                  className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg shadow-amber-500/10 hover:shadow-amber-500/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Database size={13} strokeWidth={2.5} />
                  <span>Launch Private Offline Sandbox</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom trust footer */}
        <div className="absolute bottom-8 left-0 right-0 text-center opacity-40">
          <p className="text-[9px] font-bold text-slate-500 tracking-[0.1em] uppercase">
            SECURE BANK-GRADE LAYER • TLS 1.3
          </p>
        </div>
      </div>
    </div>
  );
}
