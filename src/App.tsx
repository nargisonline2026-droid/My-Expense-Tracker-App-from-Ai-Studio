import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ReceiptText, 
  Target, 
  Repeat, 
  Wallet, 
  Users, 
  TrendingUp, 
  DollarSign,
  Calculator,
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  LogIn, 
  LogOut,
  Loader2,
  Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Dashboard } from './components/Dashboard';
import { Transactions } from './components/Transactions';
import { Budgets } from './components/Budgets';
import { Goals } from './components/Goals';
import { Splits } from './components/Splits';
import { Recurring } from './components/Recurring';
import { TaxCalculator } from './components/TaxCalculator';
import { CurrencyConverter } from './components/CurrencyConverter';
import { LoanManager } from './components/LoanManager';
import { Settings } from './components/Settings';
import { AdminPanel } from './components/AdminPanel';
import { Login } from './components/Login';
import { TransactionModal } from './components/TransactionModal';
import { useApp } from './contexts/AppContext';
import { ToastContainer } from './components/Toasts';

type Tab = 'dashboard' | 'transactions' | 'budgets' | 'loan-manager' | 'tax-calculation' | 'goals' | 'recurring' | 'splits' | 'currency-converter' | 'settings' | 'admin';

export default function App() {
  const { user, isLocalMode, signIn, logout, loading, notificationError, notificationTitle, clearNotification, showNotification, lastSyncTime, settings, signInWithEmail, enableLocalMode, addToast, isAdmin, isAdsEnabled, adNetwork, adMode, admobTestUnitId, admobRealUnitId, applovinTestUnitId, applovinRealUnitId } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isGlobalModalOpen, setIsGlobalModalOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [showBypass, setShowBypass] = useState(false);

  useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => {
        setShowBypass(true);
      }, 3500);
      return () => clearTimeout(timer);
    } else {
      setShowBypass(false);
    }
  }, [loading]);
  
  useEffect(() => {
    if (activeTab === 'admin' && !isAdmin) {
      setActiveTab('dashboard');
    }
  }, [activeTab, isAdmin]);

  const [prefilledData, setPrefilledData] = useState<any>(null);

  useEffect(() => {
    const handleSetTab = (e: any) => {
      if (e.detail) {
        setActiveTab(e.detail);
      }
    };
    const handleOpen = (e: any) => {
      setPrefilledData(e.detail?.transaction || null);
      setIsGlobalModalOpen(true);
    };
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault();
        setPrefilledData(null);
        setIsGlobalModalOpen(true);
      }
    };
    window.addEventListener('set-active-tab', handleSetTab as any);
    window.addEventListener('open-new-transaction', handleOpen as any);
    window.addEventListener('keydown', handleKeydown);
    return () => {
      window.removeEventListener('set-active-tab', handleSetTab as any);
      window.removeEventListener('open-new-transaction', handleOpen as any);
      window.removeEventListener('keydown', handleKeydown);
    };
  }, []);

  const navigation = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', name: 'Transactions', icon: ReceiptText },
    { id: 'currency-converter', name: 'Currency Rate', icon: DollarSign },
    { id: 'loan-manager', name: 'Loan Manager', icon: Users },
    { id: 'tax-calculation', name: 'Tax Calculation', icon: Calculator },
    { id: 'budgets', name: 'Budgets', icon: TrendingUp },
    { id: 'goals', name: 'Goals', icon: Target },
    { id: 'recurring', name: 'Recurring', icon: Repeat },
    { id: 'splits', name: 'Splits', icon: Users },
    { id: 'settings', name: 'Settings', icon: SettingsIcon },
    ...(isAdmin ? [{ id: 'admin', name: 'Admin / User Metrics', icon: Shield }] : []),
  ];

  const [emailInput, setEmailInput] = useState('');
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput) return;
    setIsSubmittingEmail(true);
    try {
      await signInWithEmail(emailInput);
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signIn();
    } finally {
      setIsSigningIn(false);
    }
  };

  if (loading) {
     return (
       <div className="h-screen bg-surface-50 dark:bg-surface-900 flex flex-col items-center justify-center p-6 text-center font-sans">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full mb-6"
          />
          <AnimatePresence>
            {showBypass && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-xs space-y-4"
              >
                <p className="text-xs text-surface-500 dark:text-surface-400 font-bold leading-relaxed px-2">
                  Connecting to secure database...
                  <span className="block text-[10px] text-surface-400 mt-1 font-medium">This may take longer or be blocked in certain countries/networks.</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    enableLocalMode(true);
                  }}
                  className="px-6 py-3 bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg shadow-amber-500/20 hover:bg-amber-600 active:scale-95 transition-all w-full cursor-pointer"
                >
                  Skip & Use Offline Mode (Local Users)
                </button>
              </motion.div>
            )}
          </AnimatePresence>
       </div>
     );
  }

  if (!user && !isLocalMode) {
    return <Login />;
  }

  return (
    <div id="app-root" className="flex h-screen bg-surface-50 text-surface-900 overflow-hidden font-sans relative selection:bg-accent/10 selection:text-accent">
      <ToastContainer />
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-surface-900/40 backdrop-blur-sm z-[40] md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Configuration Alert */}
      {!(import.meta as any).env.VITE_SUPABASE_URL && (
        <div id="config-warning" className="fixed top-0 left-0 right-0 z-[100] bg-amber-600 text-white text-[9px] font-extrabold py-1 px-4 text-center uppercase tracking-wider shadow-lg flex items-center justify-center gap-2">
          <span>🌍 Connection: Bypass Local Persistence is {isLocalMode ? 'ON' : 'OFF'}</span>
          <span className="opacity-60">•</span>
          <span>{isLocalMode ? "Offline Sandbox" : "Connect Database for Cloud Sync"}</span>
        </div>
      )}

      {/* Auth & Global Error Overlay */}
      {notificationError && (
        <div id="auth-error-overlay" className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-surface-100 p-8 rounded-2xl max-w-md w-full shadow-2xl border border-surface-300"
          >
            <div className="w-12 h-12 bg-danger/10 rounded-xl flex items-center justify-center text-danger mb-4">
              <Loader2 size={24} strokeWidth={2} className="animate-pulse" />
            </div>
            <h3 className="text-xl font-bold text-surface-900 mb-2">{notificationTitle || "Alert"}</h3>
            <p className="text-sm text-surface-600 mb-6 leading-relaxed">
              {notificationError}
            </p>

            {/* Offer magic link only if it is a standard non-Google sign-in error or 403, and does not relate to popups */}
            {(notificationTitle === "Sign-In Error" || notificationError.includes('403')) && 
              !notificationError.toLowerCase().includes('popup') && 
              !notificationError.toLowerCase().includes('google') && (
              <form onSubmit={handleEmailSignIn} className="space-y-3 mb-6">
                <input 
                  type="email"
                  placeholder="Enter your email"
                  className="input-standard w-full"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                />
                <button 
                  type="submit"
                  disabled={isSubmittingEmail}
                  className="btn-secondary w-full py-2.5 text-xs font-bold uppercase tracking-widest"
                >
                  {isSubmittingEmail ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Send Magic Link"}
                </button>
              </form>
            )}

            {/* Support Google Account Selector / Popup Blocked Troubleshooting without requiring manual email typing */}
            {(notificationError.toLowerCase().includes('popup') || notificationError.toLowerCase().includes('google')) && (
              <div className="mb-6 p-5 rounded-2xl bg-primary/5 border border-primary/10 text-left space-y-3.5">
                <p className="text-[11px] font-black text-primary uppercase tracking-widest leading-none">Account Chooser / Popup Support</p>
                <p className="text-xs text-surface-600 leading-relaxed font-semibold">
                  Authentication popups can be restricted inside embedded standard sandboxed frames. Please choose an option below to complete your Google account selection:
                </p>
                <div className="space-y-2 pl-0.5">
                  <p className="text-[11px] text-surface-600 font-semibold flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">1</span>
                    <span>Allow popups for this site in your browser's address bar settings.</span>
                  </p>
                  <p className="text-[11px] text-surface-600 font-semibold flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">2</span>
                    <span><strong>Recommended:</strong> Open this application in a full direct chrome tab where account selectors run natively.</span>
                  </p>
                </div>
                
                <div className="flex flex-col gap-2 pt-1.5">
                  <button 
                    type="button"
                    onClick={() => {
                      window.open(window.location.href, '_blank');
                    }}
                    className="w-full py-3 px-4 bg-primary hover:bg-primary/95 text-white rounded-xl text-[10px] font-black uppercase tracking-widest text-center cursor-pointer transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    🚀 Open App in New Tab
                  </button>
                  <button 
                    type="button"
                    onClick={async () => {
                      clearNotification();
                      await signIn();
                    }}
                    className="w-full py-3 px-4 bg-white hover:bg-surface-50 text-surface-700 border border-surface-250 rounded-xl text-[10px] font-black uppercase tracking-widest text-center cursor-pointer transition-all"
                  >
                    🔄 Retry Google Selection
                  </button>
                </div>
              </div>
            )}

            <button 
              id="close-auth-error"
              onClick={clearNotification}
              className="btn-primary w-full"
            >
              Acknowledge
            </button>
          </motion.div>
        </div>
      )}

      {/* Sidebar */}
      <motion.aside 
        id="sidebar"
        initial={false}
        animate={{ 
          width: isSidebarOpen ? 280 : 80,
          x: isMobileMenuOpen ? 0 : (typeof window !== 'undefined' && window.innerWidth < 768 ? -280 : 0)
        }}
        className={cn(
          "bg-surface-100 border-r border-surface-200 flex flex-col fixed md:relative h-full z-[50] transition-all md:translate-x-0 shadow-sm",
          !isMobileMenuOpen && "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="p-6 flex items-center justify-between">
          <div className={cn("flex items-center gap-3", !isSidebarOpen && "hidden")}>
            <div id="app-logo-box" className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg">
              E
            </div>
            <div>
              <span id="app-name" className="font-bold text-xl tracking-tight text-surface-900 block leading-none">My Expense</span>
              <span className="text-[10px] font-medium text-surface-400 capitalize">Financial Control</span>
            </div>
          </div>
          {!isSidebarOpen && (
            <div id="app-logo-box-mini" className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center mx-auto text-white font-bold shadow-md">
              E
            </div>
          )}
          <button 
            id="sidebar-toggle"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="absolute -right-3 top-8 bg-surface-100 border border-surface-300 rounded-full p-1.5 shadow-sm hover:shadow-md hover:border-primary transition-all z-30"
          >
            {isSidebarOpen ? <ChevronLeft size={12} className="text-surface-50" strokeWidth={2.5} /> : <ChevronRight size={12} className="text-surface-500" strokeWidth={2.5} />}
          </button>
        </div>

        <nav id="main-nav" className="flex-1 mt-4 px-3 space-y-1 overflow-y-auto scrollbar-hide">
          {navigation.map((item) => (
            <button
              id={`nav-item-${item.id}`}
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as Tab);
                setIsMobileMenuOpen(false);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative font-medium text-sm",
                activeTab === item.id 
                  ? "bg-primary/5 text-primary" 
                  : "text-surface-500 hover:bg-surface-200 hover:text-surface-900"
              )}
            >
              <item.icon 
                size={20} 
                strokeWidth={activeTab === item.id ? 2.5 : 2} 
                className={cn(
                  "shrink-0 transition-colors", 
                  activeTab === item.id ? "text-primary" : "text-surface-400 group-hover:text-surface-900"
                )} 
              />
              {isSidebarOpen && (
                <span className={cn(
                  "transition-all duration-300 truncate", 
                  activeTab === item.id ? "font-bold text-surface-900" : ""
                )}>
                  {item.name}
                </span>
              )}

              {!isSidebarOpen && (
                <div className="absolute left-full ml-4 px-3 py-1.5 bg-surface-900 text-surface-50 text-[10px] font-semibold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 shadow-xl whitespace-nowrap translate-x-2 group-hover:translate-x-0">
                  {item.name}
                </div>
              )}

              {activeTab === item.id && (
                <motion.div 
                  layoutId="active-nav-indicator" 
                  className="absolute left-0 w-1 h-6 bg-primary rounded-r-full" 
                />
              )}
            </button>
          ))}
        </nav>

        <div id="sidebar-footer" className="p-4 border-t border-surface-200">
          {user ? (
            isSidebarOpen ? (
              <div id="user-profile-card" className="flex items-center gap-3 px-3 py-3 rounded-xl bg-surface-50 border border-surface-200 transition-all hover:bg-surface-150 hover:shadow-sm">
                <img 
                  id="user-avatar"
                  src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || 'User'}`} 
                  alt="Avatar" 
                  className="w-10 h-10 rounded-lg shadow-sm border border-surface-200"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <p id="user-name-display" className="text-sm font-bold text-surface-900 truncate">{user.displayName || 'User'}</p>
                  <p id="sync-status" className={cn(
                    "text-[8px] font-bold uppercase tracking-wider",
                    settings.firebaseSyncDisabled ? "text-warning" : "text-success"
                  )}>
                    {settings.firebaseSyncDisabled ? "Sync Paused" : `Sync Active • ${lastSyncTime}`}
                  </p>
                </div>
                <button 
                  id="logout-button"
                  onClick={() => setIsExitModalOpen(true)}
                  className="p-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-all"
                  title="Logout"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
               <div className="relative group flex justify-center">
                 <img 
                   id="user-avatar-mini" onClick={() => setIsExitModalOpen(true)} title="Exit Session"
                   src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || 'User'}`} 
                   alt="Avatar" 
                   className="w-10 h-10 rounded-lg shadow-sm cursor-pointer ring-2 ring-surface-100 hover:ring-surface-300 transition-all"
                   referrerPolicy="no-referrer"
                 />
                 <div className="absolute left-full ml-4 px-3 py-1.5 bg-surface-900 text-surface-50 text-[10px] font-semibold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 shadow-xl whitespace-nowrap translate-x-2 group-hover:translate-x-0">
                  {user.displayName || 'Profile'}
                </div>
               </div>
            )
          ) : (
            <div className="space-y-2">
              <button 
                id="login-button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all btn-primary",
                  !isSidebarOpen && "px-0",
                  isSigningIn && "opacity-80 cursor-wait"
                )}
              >
                {isSigningIn ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
                {isSidebarOpen && <span className="text-xs uppercase tracking-wider">{isSigningIn ? 'Connecting...' : 'Connect'}</span>}
              </button>

              <button 
                id="exit-local-mode-button"
                onClick={() => setIsExitModalOpen(true)}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold transition-all bg-surface-100 hover:bg-surface-200 border border-surface-200 text-surface-600 text-xs",
                  !isSidebarOpen && "px-0"
                )}
                title="Exit Local Workspace"
              >
                <LogOut size={14} className="text-surface-500" />
                {isSidebarOpen && <span className="text-[10px] font-bold uppercase tracking-wider">Exit Session</span>}
              </button>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 flex flex-col overflow-hidden w-full relative">
        <header id="main-header" className="h-16 md:h-20 sticky top-0 bg-surface-100/90 backdrop-blur-md border-b border-surface-200 flex items-center justify-between px-4 md:px-10 z-[30]">
          <div className="flex items-center gap-3">
            <button 
              id="mobile-nav-toggle"
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 md:hidden hover:bg-surface-200 rounded-lg transition-all"
            >
              <div id="nav-logo-box-mini" className="w-8 h-8 bg-primary rounded flex items-center justify-center text-surface-50 font-bold shadow">
                M
              </div>
            </button>
            <div>
              <h2 id="view-title" className="text-lg md:text-2xl font-bold text-surface-900 tracking-tight capitalize">{activeTab.replace('-', ' ')}</h2>
              <p className="text-[9px] md:text-[10px] font-medium text-surface-500 uppercase tracking-widest">{new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-6">
             {/* Desktop Profile Greeting */}
             {user && (
               <div id="desktop-profile-greeting" className="hidden sm:flex items-center gap-3 md:gap-4 py-1 md:py-1.5 px-2 md:px-3 rounded-full bg-surface-200 border border-surface-300 shadow-sm hover:shadow-md transition-shadow group cursor-pointer" onClick={() => setActiveTab('settings')}>
                 <div className="text-right hidden md:block">
                   <p id="greeting-label" className="text-[9px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-0.5">Hello,</p>
                   <p id="user-display-name" className="text-xs font-black text-surface-900 leading-none truncate max-w-[100px]">
                     {user.displayName || user.email?.split('@')[0] || 'User'}
                   </p>
                 </div>
                 <div className="relative">
                   <img 
                     id="header-user-avatar"
                     src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || user.email || 'User'}&background=10b981&color=fff&bold=true`} 
                     alt="Profile" 
                     className="w-8 h-8 md:w-10 md:h-10 rounded-full object-cover ring-2 ring-emerald-500/10 shadow-sm group-hover:ring-emerald-500/30 transition-all"
                     referrerPolicy="no-referrer"
                     onError={(e) => {
                       (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${user.displayName || 'User'}&background=10b981&color=fff`;
                     }}
                   />
                   <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full shadow-sm" />
                 </div>
               </div>
             )}

             {!user && isLocalMode && (
               <div id="desktop-profile-greeting" className="hidden sm:flex items-center gap-3 md:gap-4 py-1 md:py-1.5 px-2 md:px-3 rounded-full bg-surface-200 border border-surface-300 shadow-sm hover:shadow-md transition-shadow group cursor-pointer animate-fade-in" onClick={() => setActiveTab('settings')}>
                 <div className="text-right hidden md:block">
                   <p id="greeting-label" className="text-[9px] font-black text-amber-600 uppercase tracking-widest leading-none mb-0.5 font-bold">Local Mode</p>
                   <p id="user-display-name" className="text-xs font-black text-surface-500 leading-none truncate max-w-[100px]">
                     Device Memory
                   </p>
                 </div>
                 <div className="relative">
                   <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                     LM
                   </div>
                   <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-amber-500 border-2 border-white rounded-full shadow-sm animate-pulse" />
                 </div>
               </div>
             )}

             <div className="flex items-center gap-2">

               <button 
                 id="new-entry-button"
                 style={{ display: activeTab === 'dashboard' ? 'none' : 'flex' }}
                 className="flex h-10 w-10 items-center justify-center bg-primary text-surface-50 rounded-xl hover:bg-primary/90 active:scale-95 transition-all shadow-sm"
                 title="Add Record"
                 onClick={() => {
                   setPrefilledData(null);
                   setIsGlobalModalOpen(true);
                 }}
               >
                 <Plus size={22} strokeWidth={3} />
               </button>
             </div>
          </div>
        </header>

        <div id="view-container" className="flex-1 overflow-y-auto p-4 md:p-8 relative scroll-smooth">
          {isAdsEnabled && (
            <motion.div 
              key={`${adNetwork}-${adMode}`}
              initial={{ height: 0, opacity: 0 }} 
              animate={{ height: 'auto', opacity: 1 }} 
              exit={{ height: 0, opacity: 0 }}
              className={cn(
                "max-w-7xl mx-auto mb-6 border p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 overflow-hidden relative group rounded-3xl transition-all duration-300",
                adNetwork === 'admob'
                  ? adMode === 'test'
                    ? "bg-gradient-to-r from-emerald-100 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/10 border-emerald-200 dark:border-emerald-800/30"
                    : "bg-gradient-to-r from-rose-100 to-amber-50 dark:from-rose-950/20 dark:to-amber-950/10 border-rose-200 dark:border-rose-800/30"
                  : adMode === 'test'
                  ? "bg-gradient-to-r from-indigo-100 to-violet-50 dark:from-indigo-950/20 dark:to-violet-950/10 border-indigo-200 dark:border-indigo-800/30"
                  : "bg-gradient-to-r from-purple-100 to-fuchsia-50 dark:from-purple-950/20 dark:to-fuchsia-950/10 border-purple-200 dark:border-purple-800/30"
              )}
            >
              <div className="absolute right-0 top-0 text-[65px] font-black font-sans text-surface-900/5 dark:text-white/5 select-none pointer-events-none transform translate-y-1 translate-x-2 uppercase">
                {adNetwork === 'admob' ? 'ADMOB' : 'APPLOVIN'}
              </div>
              <div className="flex items-center gap-4 shrink-0 sm:self-start md:self-center">
                <div className={cn(
                  "w-10 h-10 rounded-2xl text-white font-black flex items-center justify-center shadow-lg transition-all duration-300",
                  adNetwork === 'admob'
                    ? adMode === 'test'
                      ? "bg-emerald-600 shadow-emerald-500/10"
                      : "bg-rose-600 shadow-rose-500/10"
                    : adMode === 'test'
                    ? "bg-indigo-600 shadow-indigo-500/10"
                    : "bg-purple-600 shadow-purple-500/10"
                )}>
                  💵
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-white text-[8px] font-black px-1.5 py-0.5 rounded uppercase font-sans tracking-wider leading-none shadow-sm transition-all duration-300",
                      adNetwork === 'admob'
                        ? adMode === 'test'
                          ? "bg-emerald-600 shadow-emerald-500/20"
                          : "bg-rose-600 shadow-rose-500/20"
                        : adMode === 'test'
                        ? "bg-indigo-600 shadow-indigo-500/20"
                        : "bg-purple-600 shadow-purple-500/20"
                    )}>
                      {adNetwork === 'admob' ? 'AdMob' : 'AppLovin MAX'}&nbsp;
                      {adMode === 'test' ? 'Test Mode' : 'Campaign'}
                    </span>
                    <span className="text-xs font-bold text-surface-900 dark:text-white font-sans">
                      {adNetwork === 'admob'
                        ? adMode === 'test'
                          ? "Monte Carlo Budget Stimulator"
                          : "Google Direct Campaign Sponsorship"
                        : adMode === 'test'
                        ? "Mediation Stack Routing Verification"
                        : "Claim Daily Ledger Reward Partner Cash"}
                    </span>
                    <span className="font-mono text-[9px] bg-surface-200/60 dark:bg-surface-800/90 text-surface-500 dark:text-surface-400 px-2 py-0.5 rounded-lg font-black max-w-[180px] truncate" title={adNetwork === 'admob' ? (adMode === 'test' ? admobTestUnitId : admobRealUnitId) : (adMode === 'test' ? applovinTestUnitId : applovinRealUnitId)}>
                      SDK KEY: {adNetwork === 'admob' ? (adMode === 'test' ? admobTestUnitId : admobRealUnitId) : (adMode === 'test' ? applovinTestUnitId : applovinRealUnitId)}
                    </span>
                  </div>
                  <p className="text-[11px] text-surface-600 dark:text-surface-300 font-medium leading-relaxed mt-1 font-sans">
                    {adNetwork === 'admob'
                      ? adMode === 'test'
                        ? "Claim free BDT 500 Daily Reward package for simulator evaluation."
                        : "Automated spreadsheet synchronization and cross-border bank accounting."
                      : adMode === 'test'
                      ? "Testing ad integration with real-time analytics. Applovin SDK successfully initialized."
                      : "Sign up and link high-speed mobile bank to gain reward points automatically!"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 z-10">
                <a 
                  href="#" 
                  onClick={(e) => {
                    e.preventDefault();
                    addToast(
                      `Bypassed sponsor redirect! Monetization simulated with ${adNetwork === 'admob' ? 'Google' : 'AppLovin MAX'} network successfully.`, 
                      'success', 
                      3000, 
                      'Cashflow Complete'
                    );
                  }}
                  className={cn(
                    "w-full sm:w-auto text-center px-4 py-2 text-white rounded-xl text-xs font-extrabold active:scale-95 transition-all shadow-md",
                    adNetwork === 'admob'
                      ? adMode === 'test'
                        ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10"
                        : "bg-rose-600 hover:bg-rose-700 shadow-rose-600/10"
                      : adMode === 'test'
                      ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/10"
                      : "bg-purple-600 hover:bg-purple-700 shadow-purple-600/10"
                  )}
                >
                  {adMode === 'test' ? 'Activate Test Bonus' : 'Redeem Offer'}
                </a>
              </div>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              id={`tab-content-${activeTab}`}
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="max-w-7xl mx-auto w-full h-full pb-24 md:pb-0"
            >
              {activeTab === 'dashboard' && <Dashboard />}
              {activeTab === 'transactions' && <Transactions />}
              {activeTab === 'tax-calculation' && <TaxCalculator />}
              {activeTab === 'budgets' && <Budgets />}
              {activeTab === 'loan-manager' && <LoanManager />}
              {activeTab === 'goals' && <Goals />}
              {activeTab === 'recurring' && <Recurring />}
              {activeTab === 'currency-converter' && <CurrencyConverter />}
              {activeTab === 'splits' && <Splits />}
              {activeTab === 'settings' && <Settings onTriggerExit={() => setIsExitModalOpen(true)} />}
              {activeTab === 'admin' && isAdmin && <AdminPanel />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile Navigation Interface */}
        <div id="mobile-navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-[45] px-4 pb-6 pt-2 bg-gradient-to-t from-surface-100 via-surface-100 to-transparent pointer-events-none">
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex items-center justify-around bg-surface-900 text-surface-50 p-2 rounded-2xl border border-surface-700 shadow-2xl pointer-events-auto"
          >
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Home' },
              { id: 'transactions', icon: ReceiptText, label: 'Ledger' },
              { id: 'new', icon: Plus, label: 'Add', special: true },
              { id: 'tax-calculation', icon: Calculator, label: 'Tax' },
              { id: 'settings', icon: SettingsIcon, label: 'Menu' }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'new') {
                    setPrefilledData(null);
                    setIsGlobalModalOpen(true);
                  } else {
                    setActiveTab(item.id as Tab);
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all relative overflow-hidden",
                  activeTab === item.id ? "text-primary" : "text-surface-400 active:text-surface-50",
                  item.special && "active:scale-90"
                )}
              >
                {item.special ? (
                   <div className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center shadow-lg -mt-1 shadow-primary/20">
                     <Plus size={24} strokeWidth={3} />
                   </div>
                ) : (
                  <>
                    <item.icon size={22} strokeWidth={activeTab === item.id ? 2.5 : 2} />
                    <span className="text-[8px] font-bold uppercase tracking-wider mt-1">{item.label}</span>
                  </>
                )}
                {activeTab === item.id && !item.special && (
                   <motion.div layoutId="mobile-active-dot" className="absolute top-1 right-2 w-1 h-1 bg-primary rounded-full" />
                )}
              </button>
            ))}
          </motion.div>
        </div>

        <AnimatePresence>
          {isGlobalModalOpen && (
            <TransactionModal 
              onClose={() => {
                setIsGlobalModalOpen(false);
                setPrefilledData(null);
              }} 
              transaction={null}
              initialData={prefilledData}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isExitModalOpen && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
              {/* Backdrop Blur */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsExitModalOpen(false)}
                className="absolute inset-0 bg-surface-950/60 backdrop-blur-md"
              />

              {/* Modal Body */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
                className="relative bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-3xl p-6 md:p-8 shadow-2xl max-w-sm w-full z-10 space-y-6 text-center animate-fade-in"
              >
                <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100 dark:border-emerald-900/30">
                  <LogOut size={28} className="text-emerald-500" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-surface-900 dark:text-white tracking-tight">
                    Exit Workspace?
                  </h3>
                  <p className="text-xs text-surface-500 dark:text-surface-400 leading-relaxed">
                    {user 
                      ? "Are you sure you want to exit your safe workspace? Your session will be closed on this browser."
                      : "Exiting will return you to the Sign-In Workspace, allowing you to use other account methods like Google or cloud authentication."
                    }
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsExitModalOpen(false);
                      // Disable local mode if in local mode, so we return to home screen
                      enableLocalMode(false);
                      // Logout Firebase if logged in
                      await logout();
                    }}
                    className="w-full py-3.5 bg-slate-950 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md hover:bg-slate-900 dark:hover:bg-emerald-400 active:scale-95 transition-all cursor-pointer"
                  >
                    Exit & Switch Account
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setIsExitModalOpen(false)}
                    className="w-full py-3.5 border border-surface-200 dark:border-surface-800 hover:bg-surface-50 dark:hover:bg-slate-800/50 text-surface-600 dark:text-slate-300 font-bold text-xs uppercase tracking-wider rounded-2xl active:scale-95 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
