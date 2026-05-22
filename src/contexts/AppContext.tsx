import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppState, Transaction, Goal, RecurringTransaction, NetWorthSnapshot, Category, HouseholdMember, TaxReminder, ExchangeRate, Loan, LoanRepayment } from '../types';
import { StorageService } from '../services/storageService';
import { DEFAULT_MEMBERS } from '../constants';
import { Capacitor } from '@capacitor/core';
import { auth, googleProvider, facebookProvider } from '../lib/firebase';
import { User, onAuthStateChanged, signInWithPopup, signInWithEmailLink, isSignInWithEmailLink, sendSignInLinkToEmail, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, FacebookAuthProvider } from 'firebase/auth';
import { FirebaseService } from '../services/FirebaseService';
import { DriveService } from '../services/driveService';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  duration?: number;
}

export interface MonetizationConfig {
  enabled: boolean;
  networks: ('adsense' | 'unity' | 'facebook' | 'applovin')[];
  placement: 'bottom' | 'sidebar' | 'both';
  impressions: number;
  clicks: number;
  earnings: number;
  cpc: number;
  autoSimulate: boolean;
}

interface AppContextType extends AppState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  isLocalMode: boolean;
  monetization: MonetizationConfig;
  updateMonetization: (updates: Partial<MonetizationConfig>) => void;
  triggerSimulatedAdImpression: () => void;
  triggerSimulatedAdClick: () => void;
  enableLocalMode: (enabled: boolean) => void;
  notificationError: string | null;
  notificationTitle: string | null;
  toasts: ToastMessage[];
  addToast: (message: string, type: 'success' | 'error' | 'info' | 'warning', duration?: number, title?: string) => void;
  removeToast: (id: string) => void;
  signIn: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  showNotification: (title: string, message: string) => void;
  clearNotification: () => void;
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, t: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  bulkDeleteTransactions: (ids: string[]) => void;
  bulkUpdateTransactions: (ids: string[], t: Partial<Transaction>) => void;
  addGoal: (g: Omit<Goal, 'id'>) => void;
  updateGoal: (id: string, g: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addRecurring: (r: Omit<RecurringTransaction, 'id'>) => void;
  deleteRecurring: (id: string) => void;
  addNetWorthSnapshot: (s: Omit<NetWorthSnapshot, 'id'>) => void;
  updateSettings: (s: Partial<AppState['settings']>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  addMember: (m: Omit<HouseholdMember, 'id'>) => void;
  updateMember: (id: string, updates: Partial<HouseholdMember>) => void;
  deleteMember: (id: string) => void;
  setAllState: (state: AppState) => void;
  setLastUsedCurrency: (currency: string) => void;
  addTag: (tag: string) => void;
  removeTag: (tag: string) => void;
  addTaxReminder: (r: Omit<TaxReminder, 'id'>) => void;
  updateTaxReminder: (id: string, updates: Partial<TaxReminder>) => void;
  deleteTaxReminder: (id: string) => void;
  updateExchangeRates: (rates: ExchangeRate[]) => void;
  addLoan: (l: Omit<Loan, 'id'>) => void;
  updateLoan: (id: string, l: Partial<Loan>) => void;
  deleteLoan: (id: string) => void;
  addLoanRepayment: (r: Omit<LoanRepayment, 'id'>) => void;
  deleteLoanRepayment: (id: string) => void;
  backupToDrive: () => Promise<void>;
  restoreFromDrive: () => Promise<void>;
  backupLocalDataToFirestore: () => Promise<void>;
  accessToken: string | null;
  lastSyncTime: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const getCleanUserProfile = (settings: any, email: string, tags: string[]) => {
  const clean: any = {
    email: email || '',
    currency: settings.currency || 'USD',
    theme: (settings.theme === 'dark' || settings.theme === 'light') ? settings.theme : 'light',
    members: Array.isArray(settings.members) ? settings.members.map((m: any) => ({
      id: String(m.id || ''),
      name: String(m.name || ''),
      color: String(m.color || ''),
    })) : DEFAULT_MEMBERS,
    taxRates: Array.isArray(settings.taxRates) ? settings.taxRates.map((t: any) => ({
      id: String(t.id || ''),
      name: String(t.name || ''),
      rate: Number(t.rate || 0),
    })) : [],
    tags: Array.isArray(tags) ? tags.map(t => String(t)) : [],
  };

  if (settings.lastUsedCurrency) {
    clean.lastUsedCurrency = String(settings.lastUsedCurrency);
  }

  return clean;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(StorageService.load());
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [notificationTitle, setNotificationTitle] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [isLocalMode, setIsLocalMode] = useState(() => {
    return window.localStorage.getItem('isLocalMode') === 'true';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (
    message: string,
    type: 'success' | 'error' | 'info' | 'warning',
    duration = 4000,
    title?: string
  ) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type, title, duration }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    }
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const [monetization, setMonetization] = useState<MonetizationConfig>(() => {
    const saved = localStorage.getItem('monetization_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && 'enabled' in parsed) {
          return parsed;
        }
      } catch (e) {}
    }
    return {
      enabled: true,
      networks: ['adsense', 'unity', 'facebook'],
      placement: 'both',
      impressions: 1240,
      clicks: 42,
      earnings: 89.25,
      cpc: 1.50,
      autoSimulate: true
    };
  });

  const updateMonetization = (updates: Partial<MonetizationConfig>) => {
    setMonetization(prev => {
      const next = { ...prev, ...updates };
      localStorage.setItem('monetization_v1', JSON.stringify(next));
      return next;
    });
  };

  const triggerSimulatedAdImpression = () => {
    setMonetization(prev => {
      const next = {
        ...prev,
        impressions: prev.impressions + 1
      };
      localStorage.setItem('monetization_v1', JSON.stringify(next));
      return next;
    });
  };

  const triggerSimulatedAdClick = () => {
    setMonetization(prev => {
      const addUSD = prev.cpc || 1.50;
      const next = {
        ...prev,
        clicks: prev.clicks + 1,
        earnings: parseFloat((prev.earnings + addUSD).toFixed(2))
      };
      localStorage.setItem('monetization_v1', JSON.stringify(next));
      return next;
    });
  };

  // Monte Carlo Real-time Traffic and Revenue Simulator for monetization config
  useEffect(() => {
    if (!monetization.enabled || !monetization.autoSimulate) return;
    
    const interval = setInterval(() => {
      setMonetization(prev => {
        const newImpressions = prev.impressions + Math.floor(Math.random() * 3) + 1;
        // 5% organic click probability
        const didClick = Math.random() < 0.051;
        const newClicks = prev.clicks + (didClick ? 1 : 0);
        const earnedThisCycle = didClick ? parseFloat((Math.random() * 0.45 + 0.15).toFixed(2)) : 0;
        const newEarnings = parseFloat((prev.earnings + earnedThisCycle).toFixed(2));
        
        const next = {
          ...prev,
          impressions: newImpressions,
          clicks: newClicks,
          earnings: newEarnings
        };
        localStorage.setItem('monetization_v1', JSON.stringify(next));
        return next;
      });
    }, 15000); // Trigger simulation check every 15 seconds
    
    return () => clearInterval(interval);
  }, [monetization.enabled, monetization.autoSimulate]);

  // Global Exception & Rejection Interceptor with Nice Toast Messages
  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
      const msg = event.error?.message || event.message || "";
      // Ignore benign HMR/WebSocket/Vite developer framework logs
      if (/websocket|vite|hmr|failed to connect/i.test(msg)) {
        return;
      }
      console.error("Exception handled naturally:", event.error || event.message);
      addToast(
        msg || "An unexpected system error occurred",
        'error',
        6000,
        "System Error"
      );
    };

    const handleGlobalRejection = (event: PromiseRejectionEvent) => {
      console.error("Async rejection handled naturally:", event.reason);
      const msg = event.reason instanceof Error 
        ? event.reason.message 
        : typeof event.reason === 'string' 
          ? event.reason 
          : event.reason && typeof event.reason === 'object' && (event.reason as any).message
            ? (event.reason as any).message
            : "Asynchronous operation failed";
      
      // Ignore benign HMR/WebSocket/Vite developer framework logs
      if (/websocket|vite|hmr|failed to connect/i.test(msg)) {
        return;
      }

      addToast(
        msg,
        'error',
        6010,
        "Background Task Error"
      );
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleGlobalRejection);

    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleGlobalRejection);
    };
  }, []);

  const enableLocalMode = (enabled: boolean) => {
    setIsLocalMode(enabled);
    if (enabled) {
      window.localStorage.setItem('isLocalMode', 'true');
    } else {
      window.localStorage.removeItem('isLocalMode');
    }
  };

  // Theme effect
  useEffect(() => {
    const theme = state.settings.theme;
    const root = window.document.documentElement;
    
    const applyTheme = (t: string) => {
      root.classList.remove('light', 'dark');
      root.classList.add(t);
      
      // Update meta theme-color for mobile browsers
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', t === 'dark' ? '#0f172a' : '#f8fafc');
      }
    };

    applyTheme(theme);
  }, [state.settings.theme]);

  // Auth Listener
  useEffect(() => {
    // Check if magic link redirect
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const email = window.localStorage.getItem('emailForSignIn');
      if (!email) {
        showNotification("Sign-In Error", "Email confirmation is required. Please provide your email for confirmation below to complete sign-in.");
      } else {
        signInWithEmailLink(auth, email, window.location.href)
          .then(() => {
            window.localStorage.removeItem('emailForSignIn');
          })
          .catch((error) => {
            showNotification("Sign-In Error", error.message);
          });
      }
    }

    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        syncProfile(u);
        enableLocalMode(false);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const syncProfile = async (u: User) => {
    try {
      // Force enable cloud sync for the active authenticated user to download eligible profile and start dynamic subscriptions
      const isSyncDisabledInitially = state.settings.firebaseSyncDisabled;
      const currentCurrency = state.settings.currency;
      
      const profile = await FirebaseService.getUserProfile(u.uid);

      if (profile) {
        setState(s => ({ 
          ...s, 
          settings: { 
            ...s.settings, 
            ...profile,
            firebaseSyncDisabled: false,
            currency: profile.currency || currentCurrency
          } as any,
          tags: profile.tags || s.tags || []
        }));
        
        if (!profile.currency || isSyncDisabledInitially) {
          const cleanProfile = getCleanUserProfile({ ...state.settings, ...profile, firebaseSyncDisabled: false, currency: profile.currency || currentCurrency }, u.email || '', state.tags || []);
          await FirebaseService.saveUserProfile(u.uid, cleanProfile);
        }
      } else {
        // If we got null, it might be a new user OR we are offline and it's not in cache.
        // We check navigator.onLine as a heuristic.
        if (navigator.onLine) {
          // Robust Migration of offline/sandbox data to cloud database upon account security/signup
          console.log("New user registered/detected on cloud. Migrating current offline ledger states to cloud container...");
          await pushLocalDataToFirebase(u.uid, state);
          showNotification("Account Secured", "Your local transactions, goals, and budgets have been fully secured and synchronized with your new cloud account!");
        } else {
          console.log("App is offline, skipping initial profile sync/init.");
        }
      }
    } catch (error: any) {
      // Check for offline error
      const isOffline = error.isOffline || 
                       (error.code === 'unavailable') ||
                       (error.message && (
                         error.message.toLowerCase().includes('offline') || 
                         error.message.toLowerCase().includes('client is offline') || 
                         error.message.toLowerCase().includes('unavailable') ||
                         error.message.toLowerCase().includes('failed to get document')
                       )) ||
                       !navigator.onLine;
      
      if (isOffline) {
        console.warn("Sync Profile skipped: Offline (document likely not in cache)");
      } else {
        console.error("Sync Profile failed:", error);
        let displayMessage = "We couldn't sync your cloud profile. Using local data.";
        try {
          // If message is the JSON string from handleFirestoreError
          const errJson = JSON.parse(error.message);
          displayMessage += ` (${errJson.error})`;
        } catch (e) {
          displayMessage += ` (${error.message})`;
        }
        showNotification("Sync Alert", displayMessage);
      }
    }
  };

  const updateSyncTime = () => {
    setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  };

  // Firebase Subscriptions
  useEffect(() => {
    if (!user || state.settings.firebaseSyncDisabled) return;

    const unsubT = FirebaseService.subscribeToCollection(`users/${user.uid}/transactions`, (transactions) => {
      setState(s => ({ ...s, transactions: transactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()) }));
      updateSyncTime();
    });
    const unsubG = FirebaseService.subscribeToCollection(`users/${user.uid}/goals`, (goals) => {
      setState(s => ({ ...s, goals }));
      updateSyncTime();
    });
    const unsubR = FirebaseService.subscribeToCollection(`users/${user.uid}/recurring_transactions`, (recurring) => {
      setState(s => ({ ...s, recurring }));
      updateSyncTime();
    });
    const unsubN = FirebaseService.subscribeToCollection(`users/${user.uid}/net_worth`, (netWorthSnapshots) => {
      setState(s => ({ ...s, netWorthSnapshots }));
      updateSyncTime();
    });
    const unsubL = FirebaseService.subscribeToCollection(`users/${user.uid}/loans`, (loans) => {
      setState(s => ({ ...s, loans }));
      updateSyncTime();
    });
    const unsubLP = FirebaseService.subscribeToCollection(`users/${user.uid}/loan_repayments`, (loanRepayments) => {
      setState(s => ({ ...s, loanRepayments }));
      updateSyncTime();
    });
    const unsubC = FirebaseService.subscribeToCollection(`users/${user.uid}/categories`, (categories) => {
      if (categories.length > 0) {
        setState(s => ({ ...s, categories }));
        updateSyncTime();
      }
    });
    const unsubTR = FirebaseService.subscribeToCollection(`users/${user.uid}/tax_reminders`, (taxReminders) => {
      setState(s => ({ ...s, taxReminders }));
      updateSyncTime();
    });

    return () => {
      unsubT();
      unsubG();
      unsubR();
      unsubN();
      unsubL();
      unsubLP();
      unsubC();
      unsubTR();
    };
  }, [user, state.settings.firebaseSyncDisabled]);

  // Persistent local save if not logged in OR if sync is disabled
  useEffect(() => {
    if (!user || state.settings.firebaseSyncDisabled) {
      StorageService.save(state);
    }
  }, [state, user, state.settings.firebaseSyncDisabled]);

  const signIn = async () => {
    clearNotification();
    try {
      if (Capacitor.isNativePlatform()) {
        showNotification(
          "Android Sign-In Setup",
          "Third-party popups are restricted in native builds. Please use 'Sign In with Email' for instant, zero-setup sign-in! To enable Google, configure your SHA1 Key (06:23:A8:04:8C:04:96:5E:5F:81:32:C7:87:BB:9E:64:CD:1A:B3:13) and Whitelist 'localhost' in your Firebase Console Authorized Domains."
        );
        return;
      }
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setAccessToken(credential.accessToken);
      }
    } catch (error: any) {
      if (error.message && error.message.includes("operation-not-supported")) {
        showNotification("Sign-In Info", "This sign-in method is not supported inside standard WebViews. Please use the secure 'Sign In with Email' login variant!");
      } else {
        showNotification("Sign-In Error", error.message);
      }
    }
  };

  const signInWithFacebook = async () => {
    clearNotification();
    try {
      if (Capacitor.isNativePlatform()) {
        showNotification(
          "Android Sign-In Setup",
          "Third-party popups are restricted in native builds. Please use 'Sign In with Email' for instant, zero-setup sign-in!"
        );
        return;
      }
      const result = await signInWithPopup(auth, facebookProvider);
      const credential = FacebookAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setAccessToken(credential.accessToken);
      }
    } catch (error: any) {
      if (error.message && error.message.includes("operation-not-supported")) {
        showNotification("Sign-In Info", "This sign-in method is not supported inside standard WebViews. Please use the secure 'Sign In with Email' login variant!");
      } else {
        showNotification("Sign-In Error", error.message);
      }
    }
  };



  const signInWithEmail = async (email: string) => {
    clearNotification();
    try {
      await sendSignInLinkToEmail(auth, email, {
        url: window.location.origin,
        handleCodeInApp: true,
      });
      window.localStorage.setItem('emailForSignIn', email);
    } catch (error: any) {
      showNotification("Sign-In Error", error.message);
    }
  };

  const signInWithPassword = async (email: string, password: string) => {
    clearNotification();
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      showNotification("Sign-In Error", error.message);
      throw error;
    }
  };

  const signUpWithPassword = async (email: string, password: string) => {
    clearNotification();
    try {
      await createUserWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      showNotification("Registration Error", error.message);
      throw error;
    }
  };

  const showNotification = (title: string, message: string) => {
    setNotificationTitle(title);
    setNotificationError(message);
    
    // Supplement with a sleek, automated toast notification
    const lt = title ? title.toLowerCase() : '';
    const type = (lt.includes('error') || lt.includes('fail')) 
      ? 'error' 
      : (lt.includes('success') || lt.includes('complete') || lt.includes('secured'))
        ? 'success'
        : lt.includes('warn')
          ? 'warning'
          : 'info';
    addToast(message, type, 5000, title);
  };

  const clearNotification = () => {
    setNotificationTitle(null);
    setNotificationError(null);
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setState(StorageService.load());
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const addTransaction = async (t: Omit<Transaction, 'id'>) => {
    try {
      if (user && !state.settings.firebaseSyncDisabled) {
        const newId = Math.random().toString(36).substring(2, 9);
        await FirebaseService.saveDocument(`users/${user.uid}/transactions`, newId, t);
      } else {
        const newId = Math.random().toString(36).substring(2, 9);
        const newT = { ...t, id: newId } as Transaction;
        setState(s => ({ ...s, transactions: [newT, ...s.transactions] }));
      }
    } catch (error: any) {
      console.error("Add transaction failed:", error);
    }
  };

  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/transactions`, id, updates);
    }
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
  };

  const deleteTransaction = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/transactions`, id);
    }
    setState(s => ({ ...s, transactions: s.transactions.filter(t => t.id !== id) }));
  };
  
  const bulkDeleteTransactions = (ids: string[]) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      ids.forEach(id => FirebaseService.deleteDocument(`users/${user.uid}/transactions`, id));
    }
    setState(s => ({ 
      ...s, 
      transactions: s.transactions.filter(t => !ids.includes(t.id)) 
    }));
  };

  const bulkUpdateTransactions = (ids: string[], updates: Partial<Transaction>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      ids.forEach(id => FirebaseService.saveDocument(`users/${user.uid}/transactions`, id, updates));
    }
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => ids.includes(t.id) ? { ...t, ...updates } : t)
    }));
  };

  const addGoal = (g: Omit<Goal, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/goals`, newId, g);
    } else {
      const newG = { ...g, id: newId } as Goal;
      setState(s => ({ ...s, goals: [...s.goals, newG] }));
    }
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/goals`, id, updates);
    }
    setState(s => ({
      ...s,
      goals: s.goals.map(g => g.id === id ? { ...g, ...updates } as Goal : g)
    }));
  };

  const deleteGoal = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/goals`, id);
    }
    setState(s => ({ ...s, goals: s.goals.filter(g => g.id !== id) }));
  };

  const addRecurring = (r: Omit<RecurringTransaction, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/recurring_transactions`, newId, r);
    } else {
      const newR = { ...r, id: newId } as RecurringTransaction;
      setState(s => ({ ...s, recurring: [...s.recurring, newR] }));
    }
  };

  const deleteRecurring = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/recurring_transactions`, id);
    }
    setState(s => ({ ...s, recurring: s.recurring.filter(r => r.id !== id) }));
  };

  const addNetWorthSnapshot = (snapshot: Omit<NetWorthSnapshot, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/net_worth`, newId, snapshot);
    } else {
      const newS = { ...snapshot, id: newId };
      setState(s => ({ ...s, netWorthSnapshots: [newS as NetWorthSnapshot, ...s.netWorthSnapshots] }));
    }
  };

  const pushLocalDataToFirebase = async (uid: string, curState: AppState) => {
    // 1. User profile settings
    const cleanProfile = getCleanUserProfile(
      curState.settings,
      user?.email || auth.currentUser?.email || '',
      curState.tags || []
    );
    await FirebaseService.saveUserProfile(uid, cleanProfile);

    // 2. Categories
    if (curState.categories) {
      for (const cat of curState.categories) {
        const { id, ...data } = cat;
        await FirebaseService.saveDocument(`users/${uid}/categories`, id, data);
      }
    }

    // 3. Transactions
    if (curState.transactions) {
      for (const t of curState.transactions) {
        const { id, ...data } = t;
        await FirebaseService.saveDocument(`users/${uid}/transactions`, id, data);
      }
    }

    // 4. Goals
    if (curState.goals) {
      for (const g of curState.goals) {
        const { id, ...data } = g;
        await FirebaseService.saveDocument(`users/${uid}/goals`, id, data);
      }
    }

    // 5. Recurring transactions
    if (curState.recurring) {
      for (const r of curState.recurring) {
        const { id, ...data } = r;
        await FirebaseService.saveDocument(`users/${uid}/recurring_transactions`, id, data);
      }
    }

    // 6. Loans
    if (curState.loans) {
      for (const l of curState.loans) {
        const { id, ...data } = l;
        await FirebaseService.saveDocument(`users/${uid}/loans`, id, data);
      }
    }

    // 7. Loan Repayments
    if (curState.loanRepayments) {
      for (const lr of curState.loanRepayments) {
        const { id, ...data } = lr;
        await FirebaseService.saveDocument(`users/${uid}/loan_repayments`, id, data);
      }
    }

    // 8. Tax Reminders
    if (curState.taxReminders) {
      for (const tr of curState.taxReminders) {
        const { id, ...data } = tr;
        await FirebaseService.saveDocument(`users/${uid}/tax_reminders`, id, data);
      }
    }

    // 9. Net Worth Snapshots
    if (curState.netWorthSnapshots) {
      for (const nw of curState.netWorthSnapshots) {
        const { id, ...data } = nw;
        await FirebaseService.saveDocument(`users/${uid}/net_worth`, id, data);
      }
    }
  };

  const updateSettings = async (updates: Partial<AppState['settings']>) => {
    const previousDisabled = state.settings.firebaseSyncDisabled;
    const newSettings = { ...state.settings, ...updates };
    
    setState(s => ({ ...s, settings: newSettings }));

    if (user) {
      if (previousDisabled && !newSettings.firebaseSyncDisabled) {
        showNotification("Cloud Synchronization", "Syncing all local updates to your Firebase cloud database... Please wait, this may take a moment.");
        try {
          await pushLocalDataToFirebase(user.uid, { ...state, settings: newSettings });
          showNotification("Sync Complete", "Synchronization successful! All your local data has been seamlessly updated and stored securely in the cloud.");
        } catch (error: any) {
          console.error("Cloud synchronization failed:", error);
          showNotification("Sync Alert", `We couldn't push some changes to the cloud automatically: ${error.message}. Real-time synchronization is still active.`);
        }
      } else if (!newSettings.firebaseSyncDisabled) {
        const { firebaseSyncDisabled, ...dbUpdates } = updates;
        if (Object.keys(dbUpdates).length > 0) {
          FirebaseService.saveUserProfile(user.uid, dbUpdates);
        }
      }
    }
  };

  const addMember = (m: Omit<HouseholdMember, 'id'>) => {
    const newMember = { ...m, id: Math.random().toString(36).substring(2, 9) };
    const newMembers = [...state.settings.members, newMember];
    updateSettings({ members: newMembers });
  };

  const updateMember = (id: string, updates: Partial<HouseholdMember>) => {
    const newMembers = state.settings.members.map(m => m.id === id ? { ...m, ...updates } : m);
    updateSettings({ members: newMembers });
  };

  const deleteMember = (id: string) => {
    const newMembers = state.settings.members.filter(m => m.id !== id);
    updateSettings({ members: newMembers });
  };
  
  const updateCategory = (id: string, updates: Partial<Category>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/categories`, id, updates);
    }
    setState(s => ({
      ...s,
      categories: s.categories.map(c => c.id === id ? { ...c, ...updates } : c)
    }));
  };

  const setAllState = (newState: AppState) => {
    setState(newState);
  };

  const setLastUsedCurrency = (currency: string) => {
    updateSettings({ lastUsedCurrency: currency });
  };

  const addTag = (tag: string) => {
    const normalized = tag.trim().toLowerCase();
    const currentTags = state.tags || [];
    if (normalized && !currentTags.includes(normalized)) {
      const newTags = [...currentTags, normalized];
      if (user && !state.settings.firebaseSyncDisabled) {
        FirebaseService.saveUserProfile(user.uid, { tags: newTags });
      }
      setState(s => ({ ...s, tags: newTags }));
    }
  };

  const removeTag = (tag: string) => {
    const newTags = (state.tags || []).filter(t => t !== tag);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveUserProfile(user.uid, { tags: newTags });
    }
    setState(s => ({ ...s, tags: newTags }));
  };

  const addTaxReminder = (r: Omit<TaxReminder, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/tax_reminders`, newId, r);
    } else {
      const newR = { ...r, id: newId } as TaxReminder;
      setState(s => ({ ...s, taxReminders: [newR, ...(s.taxReminders || [])] }));
    }
  };

  const updateTaxReminder = (id: string, updates: Partial<TaxReminder>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/tax_reminders`, id, updates);
    }
    setState(s => ({
      ...s,
      taxReminders: (s.taxReminders || []).map(r => r.id === id ? { ...r, ...updates } : r)
    }));
  };

  const deleteTaxReminder = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/tax_reminders`, id);
    }
    setState(s => ({ ...s, taxReminders: (s.taxReminders || []).filter(r => r.id !== id) }));
  };

  const updateExchangeRates = (rates: ExchangeRate[]) => {
    setState(s => ({ ...s, exchangeRates: rates }));
  };
  
  const addLoan = (l: Omit<Loan, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/loans`, newId, l);
    } else {
      const newL = { ...l, id: newId } as Loan;
      setState(s => ({ ...s, loans: [...(s.loans || []), newL] }));
    }
  };

  const updateLoan = (id: string, updates: Partial<Loan>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/loans`, id, updates);
    }
    setState(s => ({
      ...s,
      loans: (s.loans || []).map(l => l.id === id ? { ...l, ...updates } : l)
    }));
  };

  const deleteLoan = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/loans`, id);
    }
    setState(s => ({
      ...s,
      loans: (s.loans || []).filter(l => l.id !== id),
      loanRepayments: (s.loanRepayments || []).filter(r => r.loanId !== id)
    }));
  };

  const addLoanRepayment = (r: Omit<LoanRepayment, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/loan_repayments`, newId, r);
    } else {
      const newR = { ...r, id: newId } as LoanRepayment;
      setState(s => ({ ...s, loanRepayments: [...(s.loanRepayments || []), newR] }));
    }
  };

  const deleteLoanRepayment = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/loan_repayments`, id);
    }
    setState(s => ({
      ...s,
      loanRepayments: (s.loanRepayments || []).filter(r => r.id !== id)
    }));
  };

  const backupToDrive = async () => {
    if (!accessToken) {
      showNotification("Backup Failed", "Authentication token missing. Please sign in again.");
      return;
    }
    try {
      await DriveService.saveBackup(accessToken, state);
      showNotification("Success", "Backup saved to Google Drive successfully!");
    } catch (error: any) {
      console.error("Backup failed:", error);
      showNotification("Backup Error", error.message);
    }
  };

  const restoreFromDrive = async () => {
    if (!accessToken) {
      showNotification("Restore Failed", "Authentication token missing. Please sign in again.");
      return;
    }
    if (!window.confirm("This will overwrite all current data with the backup from Google Drive. Continue?")) {
      return;
    }
    try {
      const data = await DriveService.loadBackup(accessToken);
      if (data) {
        setState(data);
        showNotification("Success", "Data restored from Google Drive successfully!");
      }
    } catch (error: any) {
      console.error("Restore failed:", error);
      showNotification("Restore Error", error.message);
    }
  };

  const backupLocalDataToFirestore = async () => {
    if (!user) {
      showNotification("Firebase Session Missing", "Please sign in using Google, Facebook, or Email first. Your local database can then be safely backed up to your dedicated cloud room.");
      return;
    }

    try {
      showNotification("Database Syncing", "Replicating local ledger nodes to secure Firebase Firestore cloud database...");
      
      await pushLocalDataToFirebase(user.uid, state);

      // Turn on continuous sync
      updateSettings({ firebaseSyncDisabled: false });
      updateSyncTime();
      
      showNotification("Backup Complete", "All offline ledger entries (transactions, targets, categories) successfully backed up to your cloud database!");
    } catch (e: any) {
      console.error("Firestore backup backupLocalDataToFirestore failed:", e);
      showNotification("Backup Error", `Failed to copy local records: ${e.message}`);
    }
  };

  const isAdmin = !!(user?.email && ['nargis.online2026@gmail.com', 'learningbd07@gmail.com'].includes(user.email.toLowerCase()));

  return (
    <AppContext.Provider value={{
      ...state,
      tags: state.tags || [],
      loans: state.loans || [],
      loanRepayments: state.loanRepayments || [],
      user,
      isAdmin,
      loading,
      isLocalMode,
      monetization,
      updateMonetization,
      triggerSimulatedAdImpression,
      triggerSimulatedAdClick,
      enableLocalMode,
      notificationError,
      notificationTitle,
      toasts,
      addToast,
      removeToast,
      accessToken,
      signIn,
      signInWithFacebook,
      signInWithEmail,
      signInWithPassword,
      signUpWithPassword,
      logout,
      showNotification,
      clearNotification,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      bulkDeleteTransactions,
      bulkUpdateTransactions,
      addGoal,
      updateGoal,
      deleteGoal,
      addRecurring,
      deleteRecurring,
      addNetWorthSnapshot,
      updateSettings,
      updateCategory,
      addMember,
      updateMember,
      deleteMember,
      setAllState,
      setLastUsedCurrency,
      addTag,
      removeTag,
      addTaxReminder,
      updateTaxReminder,
      deleteTaxReminder,
      updateExchangeRates,
      addLoan,
      updateLoan,
      deleteLoan,
      addLoanRepayment,
      deleteLoanRepayment,
      backupToDrive,
      restoreFromDrive,
      backupLocalDataToFirestore,
      lastSyncTime
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
