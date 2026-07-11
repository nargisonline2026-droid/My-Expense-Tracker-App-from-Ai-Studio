import React, { useState, useEffect, useMemo } from 'react';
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
  Shield,
  Tag,
  Menu,
  X,
  AreaChart,
  RefreshCw,
  StickyNote,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Crown,
  ArrowDown,
  ArrowUp,
  PieChart,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { cn, formatCurrency } from './lib/utils';
import { Home } from './components/Home';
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
import { Categories } from './components/Categories';
import { Login } from './components/Login';
import { Splash } from './components/Splash';
import { TransactionModal } from './components/TransactionModal';
import { KeepNote } from './components/KeepNote';
import { useApp } from './contexts/AppContext';
import { ToastContainer } from './components/Toasts';

type Tab = 'dashboard' | 'transactions' | 'budgets' | 'loan-manager' | 'tax-calculation' | 'goals' | 'recurring' | 'categories' | 'splits' | 'currency-converter' | 'settings' | 'admin' | 'keep-notes';

export default function App() {
  const { t } = useTranslation();
  const { user, isLocalMode, signIn, logout, loading, notificationError, notificationTitle, clearNotification, showNotification, lastSyncTime, settings, signInWithEmail, enableLocalMode, addToast, isAdmin, isAdsEnabled, adNetwork, adMode, admobTestUnitId, admobRealUnitId, applovinTestUnitId, applovinRealUnitId, transactions, categories, updateSettings } = useApp();



  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNavigationDrawerOpen, setIsNavigationDrawerOpen] = useState(false);
  const [isNavigationDrawerCollapsed, setIsNavigationDrawerCollapsed] = useState(false);
  const [isOverviewVisible, setIsOverviewVisible] = useState(true);

  const overviewData = useMemo(() => {
    let income = 0;
    let expense = 0;
    let thisMonth = 0;
    const now = new Date();
    transactions.forEach(t => {
      if (t.type === 'income') income += t.amount;
      if (t.type === 'expense') expense += t.amount;
      const d = new Date(t.date);
      if (t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
        thisMonth += t.amount;
      }
    });
    return {
      balance: income - expense,
      income,
      expense,
      thisMonth
    };
  }, [transactions]);
  const [isGlobalModalOpen, setIsGlobalModalOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [isSwitchAccountModalOpen, setIsSwitchAccountModalOpen] = useState(false);
  const [showBypass, setShowBypass] = useState(false);

  // Back button interception and history navigation for Android/PWA
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (isGlobalModalOpen) {
        setIsGlobalModalOpen(false);
        // Push state again so the back button is intercepted again
        window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        return;
      }
      if (isExitModalOpen) {
        setIsExitModalOpen(false);
        window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        return;
      }
      if (isSwitchAccountModalOpen) {
        setIsSwitchAccountModalOpen(false);
        window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        return;
      }
      
      if (event.state && event.state.tab) {
         if (event.state.tab !== activeTab) {
             setActiveTab(event.state.tab);
         }
      } else {
        if (activeTab !== 'dashboard') {
          setActiveTab('dashboard');
        } else {
          // Check for double tap to exit
          const currentTime = new Date().getTime();
          const lastBackPressTime = parseInt(sessionStorage.getItem('lastBackPressTime') || '0');
          const timeDiff = currentTime - lastBackPressTime;
          
          if (timeDiff < 2000) {
            // Let it exit
            window.history.go(-2); 
          } else {
            sessionStorage.setItem('lastBackPressTime', currentTime.toString());
            addToast('Tap back again to exit', 'info');
            window.history.pushState({ tab: 'dashboard' }, '', window.location.pathname);
          }
        }
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [activeTab, isGlobalModalOpen, isExitModalOpen, isSwitchAccountModalOpen, addToast]);

  // Initial history state
  useEffect(() => {
    if (!window.history.state || !window.history.state.tab) {
      window.history.replaceState({ tab: activeTab }, '', window.location.pathname);
    }
  }, []);

  const handleTabChange = (tab: Tab) => {
    if (tab !== activeTab) {
      setActiveTab(tab);
      window.history.pushState({ tab }, '', window.location.pathname);
    }
  };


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
  
  // Remove restriction so both admin and regular users can see the admin feature
  useEffect(() => {
    // Admin tab is now visible to all users
  }, [activeTab, isAdmin]);

  // Budget threshold warning engine (evaluates monthly spending against category limits at 80%)
  useEffect(() => {
    if (!settings?.budgetAlertsEnabled) return;
    if (!categories || !transactions) return;

    const d = new Date();
    const currentMonthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const notifiedKey = `notified_categories_${currentMonthStr}`;
    let alertedCategories: string[] = [];
    
    try {
      const saved = localStorage.getItem(notifiedKey);
      if (saved) alertedCategories = JSON.parse(saved);
    } catch (e) {
      console.warn("Could not read notified categories logs:", e);
    }

    const updatedAlerts = [...alertedCategories];
    let hasChanges = false;

    categories.forEach(cat => {
      // Income operates outside spending budget bounds
      if (cat.name === 'Income') return;
      if (updatedAlerts.includes(cat.id)) return;
      if (!cat.budget || cat.budget <= 0) return;

      const spent = transactions
        .filter(t => t.date.startsWith(currentMonthStr) && t.category === cat.name && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      const ratio = spent / cat.budget;
      if (ratio >= 0.8) {
        const percentage = Math.round(ratio * 100);
        const title = "⚠️ Budget Limit Reached";
        const message = `Category "${cat.name}" has reached ${percentage}% of its monthly budget. Spent: ${formatCurrency(spent, settings.currency)} of ${formatCurrency(cat.budget, settings.currency)}.`;

        // Native Desktop Notification trigger
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(title, { body: message });
          } catch (err) {
            console.warn("Could not fire desktop alert:", err);
          }
        }

        // Professional In-App Toast notification with warning details
        addToast(message, "warning", 8500, title);
        
        updatedAlerts.push(cat.id);
        hasChanges = true;
      }
    });

    if (hasChanges) {
      try {
        localStorage.setItem(notifiedKey, JSON.stringify(updatedAlerts));
      } catch (e) {
        console.warn("Could not save notified categories logs:", e);
      }
    }
  }, [transactions, categories, settings?.budgetAlertsEnabled, settings?.currency]);

  const [prefilledData, setPrefilledData] = useState<any>(null);

  useEffect(() => {
    const handleSetTab = (e: any) => {
      if (e.detail) {
        handleTabChange(e.detail);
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
    { id: 'dashboard', name: t('Dashboard', 'Home'), icon: LayoutDashboard },
    { id: 'transactions', name: t('Transactions', 'Transactions'), icon: ReceiptText },
    { id: 'currency-converter', name: t('Currency Rate', 'Currency Rate'), icon: DollarSign },
    { id: 'loan-manager', name: t('Loan Manager', 'Loan Manager'), icon: Users },
    { id: 'tax-calculation', name: t('Tax Calculation', 'Tax Calculation'), icon: Calculator },
    { id: 'budgets', name: t('Budgets', 'Budgets'), icon: TrendingUp },
    { id: 'categories', name: t('Categories', 'Categories'), icon: Tag },
    { id: 'goals', name: t('Goals', 'Goals'), icon: Target },
    { id: 'recurring', name: t('Subscription', 'Subscription'), icon: Repeat },
    { id: 'settings', name: t('Settings', 'Settings'), icon: SettingsIcon },
    { id: 'admin', name: t('Admin', 'Admin / User Metrics'), icon: Shield },
  ];

  const itemColors: Record<string, { icon: string, bg: string, hover: string }> = {
    'dashboard': { icon: 'text-indigo-500 dark:text-indigo-400', bg: 'bg-indigo-600', hover: 'hover:bg-indigo-50 dark:hover:bg-indigo-950/20' },
    'transactions': { icon: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-600', hover: 'hover:bg-emerald-50 dark:hover:bg-emerald-950/20' },
    'keep-notes': { icon: 'text-violet-500 dark:text-violet-400', bg: 'bg-violet-600', hover: 'hover:bg-violet-50 dark:hover:bg-violet-950/20' },
    'budgets': { icon: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-500', hover: 'hover:bg-rose-50 dark:hover:bg-rose-950/20' },
    'categories': { icon: 'text-purple-500 dark:text-purple-400', bg: 'bg-purple-500', hover: 'hover:bg-purple-50 dark:hover:bg-purple-950/20' },
    'goals': { icon: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-500', hover: 'hover:bg-amber-50 dark:hover:bg-amber-950/20' },
    'recurring': { icon: 'text-pink-500 dark:text-pink-400', bg: 'bg-pink-500', hover: 'hover:bg-pink-50 dark:hover:bg-pink-950/20' },
    'currency-converter': { icon: 'text-teal-500 dark:text-teal-400', bg: 'bg-teal-500', hover: 'hover:bg-teal-50 dark:hover:bg-teal-950/20' },
    'loan-manager': { icon: 'text-cyan-500 dark:text-cyan-400', bg: 'bg-cyan-500', hover: 'hover:bg-cyan-50 dark:hover:bg-cyan-950/20' },
    'tax-calculation': { icon: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-500', hover: 'hover:bg-orange-50 dark:hover:bg-orange-950/20' },
    'settings': { icon: 'text-blue-500 dark:text-blue-400', bg: 'bg-blue-600', hover: 'hover:bg-blue-50 dark:hover:bg-blue-950/20' },
    'admin': { icon: 'text-red-500 dark:text-red-400', bg: 'bg-red-500', hover: 'hover:bg-red-50 dark:hover:bg-red-950/20' },
  };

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
      <Splash 
        showBypass={showBypass} 
        onSkipLocal={() => enableLocalMode(true)} 
      />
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

      {/* Modal Navigation Drawer (Reference Design) */}
      <AnimatePresence>
        {isNavigationDrawerOpen && (
          <>
            {/* Backdrop Scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNavigationDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[180]"
            />
            
            {/* Drawer Sheet */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 350 }}
              className="fixed top-0 bottom-0 left-0 z-[190] shadow-2xl flex flex-col font-sans w-[75vw] sm:w-[300px] max-w-[340px] rounded-tr-[24px] rounded-br-[24px] overflow-hidden"
            >
              {/* Entire Drawer Background (Gradient) */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#4A1DFF] via-[#7b2cbf] to-[#3B66FF] -z-20" />
              {/* Optional ambient light */}
              <div className="absolute top-[-20%] left-[-10%] w-64 h-64 rounded-full bg-blue-400/30 blur-[80px] pointer-events-none -z-10" />

              {/* Header Section */}
              <div className="p-5 pt-8 pb-4 relative z-10">
                {/* Profile row */}
                <div className="flex items-center gap-3 mb-2">
                  <div className="relative group shrink-0">
                    <img 
                      src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || user?.email || 'User'}&background=2962FF&color=fff&bold=true`} 
                      alt="Profile" 
                      className="w-14 h-14 rounded-full object-cover ring-[3px] ring-white/20 shadow-md transition-all duration-300"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${user?.displayName || 'User'}&background=2962FF&color=fff`;
                      }}
                    />
                    <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-500 border-2 border-[#533df6] rounded-full flex items-center justify-center">
                      <CheckCircle2 size={10} className="text-white" strokeWidth={4} />
                    </span>
                  </div>
                  
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white leading-tight">
                        {settings?.firstName || settings?.lastName
                          ? `${settings.firstName || ''} ${settings.lastName || ''}`.trim()
                          : (user?.displayName || user?.email?.split('@')[0] || 'Member Profile')}
                      </h3>
                      <span className="flex items-center gap-1 text-[10px] font-black bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 px-1.5 py-0.5 rounded leading-none">
                        <Crown size={10} className="fill-yellow-400 text-yellow-400" /> PRO
                      </span>
                    </div>
                    <p className="text-[13px] text-blue-100/90 font-medium truncate max-w-[200px] mt-0.5">{user?.email || "guest@offline.user"}</p>
                  </div>
                </div>

              </div>

              {/* Main Content Area (White background) */}
              <div className="flex-1 bg-white dark:bg-slate-900 rounded-t-[32px] relative z-10 flex flex-col overflow-hidden shadow-[0_-10px_40px_rgba(0,0,0,0.15)] mt-2">
                {/* Scrollable Menu Items */}
                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 scrollbar-hide">
                  
                  {/* Top Items */}
                  <div className="space-y-0.5">
                    <button
                      onClick={() => { handleTabChange('dashboard'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer",
                        activeTab === 'dashboard' ? "bg-purple-100/50 dark:bg-purple-900/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#6c5ce7] flex items-center justify-center shadow-sm">
                          <LayoutDashboard size={16} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[14px]", activeTab === 'dashboard' ? "text-[#6c5ce7] dark:text-purple-400" : "text-slate-700 dark:text-slate-200")}>Dashboard</span>
                      </div>
                      <ChevronRight size={16} className={cn("text-slate-300", activeTab === 'dashboard' && "text-purple-400")} />
                    </button>

                    <button
                      onClick={() => { handleTabChange('transactions'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer",
                        activeTab === 'transactions' ? "bg-emerald-50 dark:bg-emerald-900/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#00b894] flex items-center justify-center shadow-sm">
                          <ReceiptText size={16} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[14px]", activeTab === 'transactions' ? "text-emerald-600 dark:text-emerald-400" : "text-slate-800 dark:text-slate-200")}>Transactions</span>
                      </div>
                      <ChevronRight size={16} className={cn("text-slate-300", activeTab === 'transactions' && "text-emerald-500")} />
                    </button>
                  </div>

                  {/* Financial Utilities */}
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1">Financial Utilities</p>
                    
                    <button
                      onClick={() => { handleTabChange('currency-converter'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'currency-converter' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#00b894] flex items-center justify-center shadow-sm">
                          <DollarSign size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Currency Rate</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { handleTabChange('loan-manager'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'loan-manager' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#0984e3] flex items-center justify-center shadow-sm">
                          <Users size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Loan Manager</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { handleTabChange('tax-calculation'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'tax-calculation' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#e17055] flex items-center justify-center shadow-sm">
                          <Calculator size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Tax Calculation</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                  </div>

                  {/* Planning & Budgeting */}
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1">Planning & Budgeting</p>
                    
                    <button
                      onClick={() => { handleTabChange('keep-notes'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'keep-notes' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#6c5ce7] flex items-center justify-center shadow-sm">
                          <StickyNote size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Keep Note</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { handleTabChange('budgets'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'budgets' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#d63031] flex items-center justify-center shadow-sm">
                          <TrendingUp size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Budgets</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { handleTabChange('categories'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'categories' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#0984e3] flex items-center justify-center shadow-sm">
                          <Tag size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Categories</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { handleTabChange('goals'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'goals' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#f39c12] flex items-center justify-center shadow-sm">
                          <Target size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Goals</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                    
                    <button
                      onClick={() => { handleTabChange('recurring'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50",
                        activeTab === 'recurring' && "bg-slate-50 dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#00cec9] flex items-center justify-center shadow-sm">
                          <Repeat size={16} className="text-white" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Subscription</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </button>
                  </div>

                  {/* Bottom Actions */}
                  <div className="space-y-0.5 pt-1">
                    <button
                      onClick={() => { handleTabChange('settings'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer",
                        activeTab === 'settings' ? "bg-purple-100/50 dark:bg-purple-900/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#6c5ce7] flex items-center justify-center shadow-sm">
                          <SettingsIcon size={16} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[14px]", activeTab === 'settings' ? "text-[#6c5ce7] dark:text-purple-400" : "text-slate-700 dark:text-slate-200")}>Settings</span>
                      </div>
                      <ChevronRight size={16} className={cn("text-slate-300", activeTab === 'settings' && "text-purple-400")} />
                    </button>

                    <button
                      onClick={() => { handleTabChange('admin'); setIsNavigationDrawerOpen(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] transition-all cursor-pointer",
                        activeTab === 'admin' ? "bg-red-50 dark:bg-red-900/20" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-[#ff4757] flex items-center justify-center shadow-sm">
                          <Shield size={16} className="text-white" />
                        </div>
                        <span className={cn("font-bold text-[14px]", activeTab === 'admin' ? "text-rose-600 dark:text-rose-400" : "text-slate-700 dark:text-slate-200")}>Admin Panel</span>
                      </div>
                      <ChevronRight size={16} className={cn("text-slate-300", activeTab === 'admin' && "text-rose-400")} />
                    </button>
                  </div>
                  
                  {/* Logout Action */}
                  <div className="px-1 pb-4 mt-1">
                    <button
                      onClick={() => { setIsNavigationDrawerOpen(false); setIsExitModalOpen(true); }}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded-[16px] hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all text-left group cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-[12px] bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:bg-slate-200 transition-colors shadow-sm">
                          <LogOut size={16} className="text-slate-700 dark:text-slate-300" />
                        </div>
                        <span className="font-bold text-[14px] text-slate-800 dark:text-slate-200">Logout</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>

                {/* Footer with version and wave */}
                <div className="relative h-[80px] flex items-center justify-center bg-[#f8f9ff] dark:bg-slate-900/50 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="absolute bottom-0 left-0 w-full h-[80px] z-0 opacity-20 dark:opacity-10 pointer-events-none">
                    <path fill="#6c5ce7" fillOpacity="1" d="M0,192L48,202.7C96,213,192,235,288,224C384,213,480,171,576,165.3C672,160,768,192,864,208C960,224,1056,224,1152,213.3C1248,203,1344,181,1392,170.7L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                  </svg>
                  <div className="relative z-10 flex items-center gap-2 mb-2">
                    <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400">My Expense Tracker</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#6c5ce7] text-white text-[11px] font-bold shadow-sm">v2.6.1</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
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
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-slate-700 border-b-[8px] border-b-slate-950 p-8 rounded-3xl max-w-md w-full shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8),0_0_20px_rgba(124,77,255,0.15)] relative overflow-hidden"
          >
            {/* Glowing top line */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 via-[#7C4DFF] to-[#7C4DFF] opacity-80" />

            <div className="w-14 h-14 bg-slate-800 border border-white/10 rounded-2xl flex items-center justify-center text-emerald-400 mb-5 shadow-inner">
              <Loader2 size={26} strokeWidth={2.5} className="animate-spin text-[#7C4DFF]" />
            </div>
            <h3 className="text-xl font-black text-white tracking-tight mb-2">{notificationTitle || "Alert"}</h3>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed font-medium">
              {notificationError}
            </p>

            {/* Offer magic link only if it is a standard non-Google sign-in error or 403, and does not relate to popups */}
            {(notificationTitle === "Sign-In Error" || (notificationError && notificationError.includes('403'))) && 
              !(notificationError || '').toLowerCase().includes('popup') && 
              !(notificationError || '').toLowerCase().includes('google') && (
              <form onSubmit={handleEmailSignIn} className="space-y-4 mb-6">
                <input 
                  type="email"
                  placeholder="Enter your email"
                  className="w-full h-12 bg-slate-950/50 border border-slate-700/50 rounded-xl px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C4DFF] focus:ring-1 focus:ring-[#7C4DFF] transition-all shadow-inner"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                />
                <button 
                  type="submit"
                  disabled={isSubmittingEmail}
                  className="w-full h-12 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-extrabold text-[11px] uppercase tracking-widest rounded-xl shadow-[0_5px_0_#0f172a] hover:shadow-[0_4px_0_#0f172a] hover:translate-y-[1px] active:shadow-[0_0px_0_#0f172a] active:translate-y-[5px] transition-all flex items-center justify-center gap-3 cursor-pointer"
                >
                  {isSubmittingEmail ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Send Magic Link"}
                </button>
              </form>
            )}

            {/* Support Google Account Selector / Popup Blocked Troubleshooting without requiring manual email typing */}
            {((notificationError || '').toLowerCase().includes('popup') || (notificationError || '').toLowerCase().includes('google')) && (
              <div className="mb-6 p-5 rounded-2xl bg-slate-950/40 border border-white/5 text-left space-y-3.5">
                <p className="text-[11px] font-black text-[#7C4DFF] uppercase tracking-widest leading-none">Account Chooser / Popup Support</p>
                <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                  Authentication popups can be restricted inside embedded standard sandboxed frames. Please choose an option below to complete your Google account selection:
                </p>
                <div className="space-y-2 pl-0.5">
                  <p className="text-[11px] text-slate-300 font-semibold flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#7C4DFF]/20 text-[#7C4DFF] flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">1</span>
                    <span>Allow popups for this site in your browser's address bar settings.</span>
                  </p>
                  <p className="text-[11px] text-slate-300 font-semibold flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#7C4DFF]/20 text-[#7C4DFF] flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">2</span>
                    <span><strong>Recommended:</strong> Open this application in a full direct chrome tab where account selectors run natively.</span>
                  </p>
                </div>
                
                <div className="flex flex-col gap-3 pt-3">
                  <button 
                    type="button"
                    onClick={() => {
                      window.open(window.location.href, '_blank');
                    }}
                    className="w-full h-12 bg-white hover:bg-slate-50 text-slate-900 font-extrabold text-[11px] uppercase tracking-widest rounded-xl shadow-[0_5px_0_#94a3b8] hover:shadow-[0_4px_0_#94a3b8] hover:translate-y-[1px] active:shadow-[0_0px_0_#94a3b8] active:translate-y-[5px] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    🚀 Open App in New Tab
                  </button>
                  <button 
                    type="button"
                    onClick={async () => {
                      clearNotification();
                      await signIn();
                    }}
                    className="w-full h-12 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-extrabold text-[11px] uppercase tracking-widest rounded-xl shadow-[0_5px_0_#0f172a] hover:shadow-[0_4px_0_#0f172a] hover:translate-y-[1px] active:shadow-[0_0px_0_#0f172a] active:translate-y-[5px] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    🔄 Retry Google Selection
                  </button>
                </div>
              </div>
            )}

            <button 
              id="close-auth-error"
              onClick={clearNotification}
              className="w-full h-12 bg-gradient-to-r from-[#7C4DFF] to-indigo-600 hover:from-indigo-600 hover:to-[#7C4DFF] text-white rounded-xl flex items-center justify-center gap-2 shadow-[0_5px_0_#4c1d95] hover:shadow-[0_4px_0_#4c1d95] hover:translate-y-[1px] active:shadow-[0_0px_0_#4c1d95] active:translate-y-[5px] transition-all cursor-pointer font-black text-xs uppercase tracking-widest mt-2"
            >
              OK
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
                handleTabChange(item.id as Tab);
                setIsMobileMenuOpen(false);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all group relative font-medium text-sm",
                activeTab === item.id 
                  ? "bg-primary/5 text-primary" 
                  : "text-surface-700 font-bold hover:bg-surface-200 hover:text-surface-900"
              )}
            >
              <item.icon 
                size={20} 
                strokeWidth={activeTab === item.id ? 2.5 : 2} 
                className={cn(
                  "shrink-0 transition-colors", 
                  activeTab === item.id ? "text-primary" : "text-surface-600 group-hover:text-surface-900"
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
                  <p id="user-name-display" className="text-sm font-bold text-surface-900 truncate">
                    {settings?.firstName || settings?.lastName
                      ? `${settings.firstName || ''} ${settings.lastName || ''}`.trim()
                      : (user.displayName || 'User')}
                  </p>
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
                  {settings?.firstName || settings?.lastName ? `${settings.firstName || ''} ${settings.lastName || ''}`.trim() : (user.displayName || 'Profile')}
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
                  "w-full flex items-center justify-center gap-2 py-2 rounded-xl font-bold transition-all bg-surface-100 hover:bg-surface-200 border border-surface-200 text-surface-600 text-xs",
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
              id="header-drawer-toggle"
              onClick={() => setIsNavigationDrawerOpen(true)}
              className="p-2 hover:bg-surface-250 text-[#a855f7] hover:text-[#7C4DFF] active:scale-95 rounded-xl transition-all flex items-center justify-center cursor-pointer"
              title="Open Navigation Menu"
            >
              <Menu size={24} strokeWidth={2.5} />
            </button>
            <div>
              <h2 id="view-title" className="text-lg md:text-2xl font-bold text-surface-900 tracking-tight capitalize">
                {activeTab === 'dashboard' ? 'Home' : activeTab.replace('-', ' ')}
              </h2>
              <p className="text-[9px] md:text-[10px] font-medium text-surface-500 uppercase tracking-widest">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-6">
             {/* Desktop Profile Greeting */}
             {user && (
               <div id="desktop-profile-greeting" className="hidden sm:flex items-center gap-3 md:gap-4 py-1 md:py-1.5 px-2 md:px-3 rounded-full bg-surface-200 border border-surface-300 shadow-sm hover:shadow-md transition-shadow group cursor-pointer" onClick={() => handleTabChange('settings')}>
                 <div className="text-right hidden md:block">
                   <p id="greeting-label" className="text-[9px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-0.5">Hello,</p>
                   <p id="user-display-name" className="text-xs font-black text-surface-900 leading-none truncate max-w-[100px]">
                     {settings?.firstName || settings?.lastName ? `${settings.firstName || ''} ${settings.lastName || ''}`.trim() : (user.displayName || user.email?.split('@')[0] || 'User')}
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
               <div id="desktop-profile-greeting" className="hidden sm:flex items-center gap-3 md:gap-4 py-1 md:py-1.5 px-2 md:px-3 rounded-full bg-surface-200 border border-surface-300 shadow-sm hover:shadow-md transition-shadow group cursor-pointer animate-fade-in" onClick={() => handleTabChange('settings')}>
                 <div className="text-right hidden md:block">
                   <p id="greeting-label" className="text-[9px] font-black text-amber-600 uppercase tracking-widest leading-none mb-0.5 font-bold">Guest Mode</p>
                   <p id="user-display-name" className="text-xs font-black text-surface-500 leading-none truncate max-w-[100px]">
                     Guest User
                   </p>
                 </div>
                 <div className="relative">
                   <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                     GU
                   </div>
                   <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-amber-500 border-2 border-white rounded-full shadow-sm animate-pulse" />
                 </div>
               </div>
             )}

             <div className="flex items-center gap-2">
               {(activeTab === 'dashboard' || activeTab === 'transactions') && (
                 <button 
                   id="new-entry-button"
                   className="hidden md:flex h-10 w-10 items-center justify-center bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:scale-95 transition-all shadow-sm"
                   title="Add Record"
                   onClick={() => {
                     setPrefilledData(null);
                     setIsGlobalModalOpen(true);
                   }}
                 >
                   <Plus size={22} strokeWidth={3} />
                 </button>
               )}
             </div>
          </div>
        </header>

        {isAdsEnabled && (
          <div className="px-2.5 sm:px-4 md:px-6 pt-2">
            <motion.div 
              key={`${adNetwork}-${adMode}`}
              initial={{ height: 0, opacity: 0 }} 
              animate={{ height: 'auto', opacity: 1 }} 
              exit={{ height: 0, opacity: 0 }}
              className={cn(
                "max-w-7xl mx-auto mb-1.5 border p-1.5 px-3 md:p-2 md:px-4 flex flex-row items-center justify-between gap-10 overflow-hidden relative group rounded-xl transition-all duration-300 min-h-[48px] md:min-h-[50px] shadow-xs",
                adNetwork === 'admob'
                  ? adMode === 'test'
                    ? "bg-gradient-to-r from-emerald-100 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/10 border-emerald-200 dark:border-emerald-800/30"
                    : "bg-gradient-to-r from-rose-100 to-amber-50 dark:from-rose-950/20 dark:to-amber-950/10 border-rose-200 dark:border-rose-800/30"
                  : adMode === 'test'
                  ? "bg-gradient-to-r from-indigo-100 to-violet-50 dark:from-indigo-950/20 dark:to-violet-950/10 border-indigo-200 dark:border-indigo-800/30"
                  : "bg-gradient-to-r from-purple-100 to-fuchsia-50 dark:from-purple-950/20 dark:to-fuchsia-950/10 border-purple-200 dark:border-purple-800/30"
              )}
            >
              <div className="absolute right-0 top-0 text-[18px] md:text-[24px] font-black font-sans text-surface-900/5 dark:text-white/5 select-none pointer-events-none transform translate-y-1 translate-x-2 uppercase">
                {adNetwork === 'admob' ? 'ADMOB' : 'APPLOVIN'}
              </div>
              <div className="flex items-center gap-2 md:gap-3 shrink-0 flex-1 min-w-0">
                <div className={cn(
                  "w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-white text-sm font-black flex items-center justify-center shadow-xs shrink-0 transition-all duration-300",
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
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                    <span className={cn(
                      "text-white text-[7px] md:text-[8px] font-black px-1.5 py-0.5 rounded uppercase font-sans tracking-wider leading-none shadow-sm transition-all duration-300",
                      adNetwork === 'admob'
                        ? adMode === 'test'
                          ? "bg-emerald-600 shadow-emerald-500/20"
                          : "bg-rose-600 shadow-rose-500/20"
                        : adMode === 'test'
                        ? "bg-indigo-600 shadow-indigo-500/20"
                        : "bg-purple-600 shadow-purple-500/20"
                    )}>
                      {adNetwork === 'admob' ? 'AdMob' : 'AppLovin MAX'}&nbsp;
                      {adMode === 'test' ? 'Test' : 'Live'}
                    </span>
                    <span className="text-[10px] md:text-xs font-bold text-surface-900 dark:text-white font-sans truncate pr-1">
                      {adNetwork === 'admob'
                        ? adMode === 'test'
                          ? "Monte Carlo Evaluation"
                          : "Google Direct Sponsorship"
                        : adMode === 'test'
                        ? "AppLovin Integration Active"
                        : "Claim Partner Cash Rewards"}
                    </span>
                    <span className="hidden lg:inline-block font-mono text-[8px] bg-surface-200/60 dark:bg-surface-800/90 text-surface-500 dark:text-surface-400 px-1.5 py-0.5 rounded font-black max-w-[120px] truncate" title={adNetwork === 'admob' ? (adMode === 'test' ? admobTestUnitId : admobRealUnitId) : (adMode === 'test' ? applovinTestUnitId : applovinRealUnitId)}>
                      SDK: {adNetwork === 'admob' ? (adMode === 'test' ? admobTestUnitId : admobRealUnitId) : (adMode === 'test' ? applovinTestUnitId : applovinRealUnitId)}
                    </span>
                  </div>
                  <p className="hidden sm:block text-[9px] md:text-[10px] text-surface-600 dark:text-surface-300 font-medium leading-tight mt-0.5 font-sans truncate">
                    {adNetwork === 'admob'
                      ? adMode === 'test'
                        ? "Claim free BDT 500 Daily Reward package for evaluation."
                        : "Automated spreadsheet synchronization and cross-border bank accounting."
                      : adMode === 'test'
                      ? "Testing ad integration with real-time analytics."
                      : "Link bank accounts to gain reward points automatically!"}
                  </p>
                </div>
              </div>
              <div className="flex items-center shrink-0 z-10">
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
                    "px-2.5 py-1 md:px-3 md:py-1.5 text-white rounded-lg text-[9px] md:text-xs font-extrabold active:scale-95 transition-all shadow-xs shrink-0 whitespace-nowrap",
                    adNetwork === 'admob'
                      ? adMode === 'test'
                        ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/5"
                        : "bg-rose-600 hover:bg-rose-700 shadow-rose-500/5"
                      : adMode === 'test'
                      ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/5"
                      : "bg-purple-600 hover:bg-purple-700 shadow-purple-500/5"
                  )}
                >
                  {adMode === 'test' ? 'Get Bonus' : 'Redeem'}
                </a>
              </div>
            </motion.div>
          </div>
          )}
        <div id="view-container" className="flex-1 overflow-y-auto p-2.5 sm:p-4 md:p-6 relative scroll-smooth bg-surface-50">
          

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
              {activeTab === 'dashboard' && <Home />}
              {activeTab === 'transactions' && <Transactions />}
              {activeTab === 'keep-notes' && <KeepNote />}
              {activeTab === 'tax-calculation' && <TaxCalculator />}
              {activeTab === 'budgets' && <Budgets />}
              {activeTab === 'loan-manager' && <LoanManager />}
              {activeTab === 'goals' && <Goals />}
              {activeTab === 'recurring' && <Recurring />}
              {activeTab === 'categories' && <Categories />}
              {activeTab === 'currency-converter' && <CurrencyConverter />}
              {activeTab === 'splits' && <Splits />}
              {activeTab === 'settings' && <Settings onTriggerExit={() => setIsExitModalOpen(true)} />}
              {activeTab === 'admin' && <AdminPanel />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile Navigation Interface */}
        <div id="mobile-navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-[45] px-4 pb-5 pt-1 bg-gradient-to-t from-surface-100 via-surface-100 to-transparent pointer-events-none">
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex items-center justify-between w-full bg-surface-100 dark:bg-surface-200 text-surface-900 p-1.5 rounded-3xl border border-surface-300 shadow-2xl pointer-events-auto relative"
          >
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: t('Home', 'Home') },
              { id: 'transactions', icon: ReceiptText, label: t('Txns', 'Txns') },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id as Tab)}
                className={cn(
                  "flex flex-col items-center justify-center py-2 px-1 flex-1 rounded-xl transition-all relative overflow-hidden",
                  activeTab === item.id ? "text-primary dark:text-blue-400 bg-primary/10 dark:bg-blue-500/15 font-black" : "text-surface-700 active:text-surface-950 font-bold"
                )}
              >
                <item.icon size={18} strokeWidth={activeTab === item.id ? 2.5 : 2} />
                <span className="text-[9px] font-black uppercase tracking-wider mt-1">{item.label}</span>
                {activeTab === item.id && (
                   <motion.div layoutId="mobile-active-dot" className="absolute top-1 right-1/4 w-1.5 h-1.5 bg-primary dark:bg-blue-400 rounded-full shadow-[0_0_8px_#a855f7]" />
                )}
              </button>
            ))}

            {/* Central Action Button (Spacer + Absolute FAB) */}
            <div className="flex justify-center flex-shrink-0 w-14 sm:w-16">
              {(activeTab === 'dashboard' || activeTab === 'transactions') && (
                <button
                  onClick={() => {
                    setPrefilledData(null);
                    setIsGlobalModalOpen(true);
                  }}
                  className="absolute left-1/2 -translate-x-1/2 -top-6 flex flex-col items-center justify-center bg-blue-600 text-white rounded-full w-[3.25rem] h-[3.25rem] sm:w-14 sm:h-14 shadow-[0_8px_20px_-4px_rgba(37,99,235,0.6)] active:scale-95 transition-all border-[4px] border-surface-100 dark:border-surface-200 hover:bg-blue-500 z-50"
                >
                  <Plus size={24} strokeWidth={3} />
                </button>
              )}
            </div>

            {[
              { id: 'loan-manager', icon: Users, label: t('Loan', 'Loan') },
              { id: 'settings', icon: SettingsIcon, label: t('Menu', 'Menu') }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id as Tab)}
                className={cn(
                  "flex flex-col items-center justify-center py-2 px-1 flex-1 rounded-xl transition-all relative overflow-hidden",
                  activeTab === item.id ? "text-primary dark:text-blue-400 bg-primary/10 dark:bg-blue-500/15 font-black" : "text-surface-700 active:text-surface-950 font-bold"
                )}
              >
                <item.icon size={18} strokeWidth={activeTab === item.id ? 2.5 : 2} />
                <span className="text-[9px] font-black uppercase tracking-wider mt-1">{item.label}</span>
                {activeTab === item.id && (
                   <motion.div layoutId="mobile-active-dot" className="absolute top-1 right-1/4 w-1.5 h-1.5 bg-primary dark:bg-blue-400 rounded-full shadow-[0_0_8px_#a855f7]" />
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

        <AnimatePresence>
          {isSwitchAccountModalOpen && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
              {/* Backdrop Blur */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSwitchAccountModalOpen(false)}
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
                <div className="w-16 h-16 bg-[#a855f7]/10 rounded-2xl flex items-center justify-center mx-auto border border-[#a855f7]/25">
                  <RefreshCw size={28} className="text-[#a855f7] hover:rotate-180 transition-transform duration-500" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-surface-900 dark:text-white tracking-tight">
                    Switch Account?
                  </h3>
                  <p className="text-xs text-surface-500 dark:text-surface-400 leading-relaxed">
                    You will be signed out from your current profile ({user?.email || "guest@offline.user"}) and returned to the profile selector to sign in with a different account.
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsSwitchAccountModalOpen(false);
                      enableLocalMode(false);
                      await logout();
                    }}
                    className="w-full py-3.5 bg-[#a855f7] text-[#F2F4F7] font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-[#a855f7]/15 hover:bg-[#a855f7]/90 active:scale-95 transition-all cursor-pointer"
                  >
                    Confirm & Switch
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setIsSwitchAccountModalOpen(false)}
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
