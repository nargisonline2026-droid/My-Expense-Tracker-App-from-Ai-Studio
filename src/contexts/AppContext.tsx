import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, Transaction, Goal, RecurringTransaction, NetWorthSnapshot, Category, HouseholdMember, TaxReminder, ExchangeRate, Loan, LoanRepayment } from '../types';
import { StorageService } from '../services/storageService';
import { CurrencyService } from '../services/currencyService';
import { DEFAULT_MEMBERS } from '../constants';
import { Capacitor } from '@capacitor/core';
import { auth, googleProvider, googleDriveProvider, facebookProvider } from '../lib/firebase';
import { User, onAuthStateChanged, signInWithPopup, signInWithEmailLink, isSignInWithEmailLink, sendSignInLinkToEmail, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, FacebookAuthProvider, sendPasswordResetEmail } from 'firebase/auth';
import { FirebaseService } from '../services/FirebaseService';
import { DriveService, DriveBackupFile } from '../services/driveService';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  duration?: number;
}

interface AppContextType extends AppState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  isLocalMode: boolean;
  enableLocalMode: (enabled: boolean) => void;
  isAdsEnabled: boolean;
  toggleAds: (val: boolean) => void;
  adNetwork: 'admob' | 'applovin' | 'meta';
  toggleAdNetwork: (val: 'admob' | 'applovin' | 'meta') => void;
  adMode: 'test' | 'real';
  toggleAdMode: (val: 'test' | 'real') => void;
  admobTestUnitId: string;
  admobRealUnitId: string;
  applovinTestUnitId: string;
  applovinRealUnitId: string;
  metaTestUnitId: string;
  metaRealUnitId: string;
  updateAdUnitIds: (keys: {
    admobTestUnitId?: string;
    admobRealUnitId?: string;
    applovinTestUnitId?: string;
    applovinRealUnitId?: string;
    metaTestUnitId?: string;
    metaRealUnitId?: string;
  }) => void;
  notificationError: string | null;
  notificationTitle: string | null;
  toasts: ToastMessage[];
  addToast: (message: string, type: 'success' | 'error' | 'info' | 'warning', duration?: number, title?: string) => void;
  removeToast: (id: string) => void;
  signIn: () => Promise<void>;
  connectGoogleDrive: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (email: string, password: string) => Promise<void>;
  sendPasswordResetEmail: (email: string) => Promise<void>;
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
  updateRecurring: (id: string, r: Partial<RecurringTransaction>) => void;
  deleteRecurring: (id: string) => void;
  addNetWorthSnapshot: (s: Omit<NetWorthSnapshot, 'id'>) => void;
  updateSettings: (s: Partial<AppState['settings']>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  addCategory: (c: Omit<Category, 'id'>) => void;
  deleteCategory: (id: string) => void;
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
  restoreFromDrive: (fileId?: string) => Promise<void>;
  getAvailableBackups: () => Promise<DriveBackupFile[]>;
  loadBackupPreview: (fileId?: string) => Promise<any>;
  backupLocalDataToFirestore: () => Promise<void>;
  accessToken: string | null;
  lastSyncTime: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const getCleanUserProfile = (settings: any, email: string, tags: string[], displayName?: string | null) => {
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
    lastActiveAt: new Date().toISOString(),
    displayName: settings.displayName || displayName || email.split('@')[0] || 'User',
    firstName: settings.firstName || '',
    lastName: settings.lastName || '',
    createdAt: settings.createdAt || new Date().toISOString(),
    budgetAlertsEnabled: typeof settings.budgetAlertsEnabled === 'boolean' ? settings.budgetAlertsEnabled : false,
    pushNotificationsEnabled: typeof settings.pushNotificationsEnabled === 'boolean' ? settings.pushNotificationsEnabled : true,
    emailAlertsEnabled: typeof settings.emailAlertsEnabled === 'boolean' ? settings.emailAlertsEnabled : false,
    dailyRemindersEnabled: typeof settings.dailyRemindersEnabled === 'boolean' ? settings.dailyRemindersEnabled : true,
    language: settings.language || 'en',
    driveAutoSync: typeof settings.driveAutoSync === 'boolean' ? settings.driveAutoSync : false,
    backupSchedule: settings.backupSchedule || 'none',
    backupTime: settings.backupTime || '00:00',
    lastScheduledBackupTime: settings.lastScheduledBackupTime || 0,
  };

  if (settings.lastUsedCurrency) {
    clean.lastUsedCurrency = String(settings.lastUsedCurrency);
  }

  return clean;
};

let magicLinkProcessed = false;
let authInProgress = false;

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
  const [isAdsEnabled, setIsAdsEnabled] = useState(() => {
    return window.localStorage.getItem('isAdsEnabled') !== 'false';
  });

  const toggleAds = (val: boolean) => {
    window.localStorage.setItem('isAdsEnabled', String(val));
    setIsAdsEnabled(val);
  };

  const [adNetwork, setAdNetwork] = useState<'admob' | 'applovin' | 'meta'>(() => {
    const saved = window.localStorage.getItem('adNetwork');
    return (saved === 'admob' || saved === 'applovin' || saved === 'meta') ? saved : 'admob';
  });

  const [adMode, setAdMode] = useState<'test' | 'real'>(() => {
    const saved = window.localStorage.getItem('adMode');
    return (saved === 'test' || saved === 'real') ? saved : 'test';
  });

  const toggleAdNetwork = (val: 'admob' | 'applovin' | 'meta') => {
    window.localStorage.setItem('adNetwork', val);
    setAdNetwork(val);
  };

  const toggleAdMode = (val: 'test' | 'real') => {
    window.localStorage.setItem('adMode', val);
    setAdMode(val);
  };

  const [admobTestUnitId, setAdmobTestUnitId] = useState<string>(() => {
    return window.localStorage.getItem('admobTestUnitId') || 'ca-app-pub-3940256099942544/6300978111';
  });

  const [admobRealUnitId, setAdmobRealUnitId] = useState<string>(() => {
    return window.localStorage.getItem('admobRealUnitId') || 'ca-app-pub-5945103047182210/banner8892';
  });

  const [applovinTestUnitId, setApplovinTestUnitId] = useState<string>(() => {
    return window.localStorage.getItem('applovinTestUnitId') || 'applovin_test_banner_zone_1';
  });

  const [applovinRealUnitId, setApplovinRealUnitId] = useState<string>(() => {
    return window.localStorage.getItem('applovinRealUnitId') || 'applovin_real_banner_zone_8892';
  });

  const [metaTestUnitId, setMetaTestUnitId] = useState<string>(() => {
    return window.localStorage.getItem('metaTestUnitId') || 'IMG_16_9_APP_INSTALL#YOUR_PLACEMENT_ID';
  });

  const [metaRealUnitId, setMetaRealUnitId] = useState<string>(() => {
    return window.localStorage.getItem('metaRealUnitId') || 'YOUR_PLACEMENT_ID_REAL';
  });

  const updateAdUnitIds = (keys: {
    admobTestUnitId?: string;
    admobRealUnitId?: string;
    applovinTestUnitId?: string;
    applovinRealUnitId?: string;
    metaTestUnitId?: string;
    metaRealUnitId?: string;
  }) => {
    if (keys.admobTestUnitId !== undefined) {
      window.localStorage.setItem('admobTestUnitId', keys.admobTestUnitId || '');
      setAdmobTestUnitId(keys.admobTestUnitId || '');
    }
    if (keys.admobRealUnitId !== undefined) {
      window.localStorage.setItem('admobRealUnitId', keys.admobRealUnitId || '');
      setAdmobRealUnitId(keys.admobRealUnitId || '');
    }
    if (keys.applovinTestUnitId !== undefined) {
      window.localStorage.setItem('applovinTestUnitId', keys.applovinTestUnitId || '');
      setApplovinTestUnitId(keys.applovinTestUnitId || '');
    }
    if (keys.applovinRealUnitId !== undefined) {
      window.localStorage.setItem('applovinRealUnitId', keys.applovinRealUnitId || '');
      setApplovinRealUnitId(keys.applovinRealUnitId || '');
    }
    if (keys.metaTestUnitId !== undefined) {
      window.localStorage.setItem('metaTestUnitId', keys.metaTestUnitId || '');
      setMetaTestUnitId(keys.metaTestUnitId || '');
    }
    if (keys.metaRealUnitId !== undefined) {
      window.localStorage.setItem('metaRealUnitId', keys.metaRealUnitId || '');
      setMetaRealUnitId(keys.metaRealUnitId || '');
    }
  };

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

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (notificationError && notificationTitle) {
      const lt = notificationTitle.toLowerCase();
      // Do not auto-hide sign-in or registration errors (to let users see the error, and optionally provide email to send magic link, or instructions for popup)
      const isLoginRelated = lt.includes('sign-in') || lt.includes('registration') || lt.includes('reset');
      
      if (!isLoginRelated) {
        timeoutId = setTimeout(() => {
          clearNotification();
        }, 5000);
      }
    }
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [notificationError, notificationTitle]);

  // Global Exception & Rejection Interceptor with Nice Toast Messages
  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
      event.preventDefault();
      const msg = event.error?.message || event.message || "";
      
      // Ignore empty, undefined, or benign HMR/WebSocket/Vite developer framework logs
      if (!msg || /websocket|vite|hmr|failed to connect|hot update/i.test(msg)) {
        return;
      }

      // Check for benign platform sandbox/iframe restrictions or Firestore automated offline warnings
      const isBenignSandbox = /storage|indexeddb|localstorage|sessionstorage|cookie|insecure|security|permission|aborted|cancelled|network-request-failed|popup-closed|firestore|firebase|could not reach|backend didn't respond|offline/i.test(msg);
      
      if (isBenignSandbox) {
        return;
      }

      addToast(
        msg || "An unexpected system error occurred",
        'error',
        6000,
        "System Error"
      );
    };

    const handleGlobalRejection = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      const reason = event.reason;
      
      // If there's no reason at all, treat it as a silent benign rejection to avoid spamming the UI or test logs
      if (reason === undefined || reason === null || reason === "") {
        return;
      }

      let msg = reason instanceof Error 
        ? reason.message 
        : typeof reason === 'string' 
          ? reason 
          : reason && typeof reason === 'object' && (reason as any).message
            ? (reason as any).message
            : "";

      // Convert full object details stringification to detect hidden Firestore attributes
      const reasonStr = String(reason);
      const isFirestoreMsg = /firestore|firebase|could not reach|backend didn't respond|offline/i.test(msg) || 
                             /firestore|firebase|could not reach|backend didn't respond|offline/i.test(reasonStr);

      if (isFirestoreMsg) {
        return;
      }

      // If resolving message results in empty fallback and it wasn't a firestore trigger, assign standard text
      if (!msg) {
        msg = "Asynchronous operation failed";
      }

      // Ignore benign HMR/WebSocket/Vite developer framework logs
      if (/websocket|vite|hmr|failed to connect|hot update/i.test(msg)) {
        return;
      }

      // Check for benign platform sandbox/iframe restrictions
      const isBenignSandbox = /storage|indexeddb|localstorage|sessionstorage|cookie|insecure|security|permission|aborted|cancelled|network-request-failed|popup-closed/i.test(msg);
      
      if (isBenignSandbox) {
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
      root.classList.remove('dark');
      root.classList.add('light');
      
      // Update meta theme-color for mobile browsers
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', '#f8fafc');
      }
    };

    applyTheme('light');
  }, [state.settings.theme]);

  // Auth Listener
  useEffect(() => {
    // Check if magic link redirect
    if (isSignInWithEmailLink(auth, window.location.href)) {
      if (!magicLinkProcessed) {
        magicLinkProcessed = true;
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
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const wasLocal = window.localStorage.getItem('isLocalMode') === 'true';
        if (wasLocal) {
          try {
            const currentState = StorageService.load();
            await pushLocalDataToFirebase(u.uid, currentState);
          } catch (e) {
            console.error("Failed to sync offline data to cloud during login:", e);
          }
        }
        syncProfile(u);
        enableLocalMode(false);
      }
      setUser(u);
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
        if (profile.status === 'banned' || profile.status === 'disable') {
          const { signOut } = await import('firebase/auth');
          await signOut(auth);
          showNotification("Account Inactive", `Your account is currently ${profile.status === 'banned' ? 'banned' : 'disabled'}. Please contact support.`);
          return;
        }

        const welcomeCurrency = window.localStorage.getItem('welcome_currency');
        const finalCurrency = welcomeCurrency || profile.currency || currentCurrency;
        
        // If we used the welcome currency, clean it up from localStorage
        if (welcomeCurrency) {
          window.localStorage.removeItem('welcome_currency');
        }

        const updatedProfile = {
          ...profile,
          lastActiveAt: new Date().toISOString()
        };
        setState(s => ({ 
          ...s, 
          settings: { 
            ...s.settings, 
            ...updatedProfile,
            firebaseSyncDisabled: false,
            currency: finalCurrency
          } as any,
          tags: profile.tags || s.tags || []
        }));
        
        const cleanProfile = getCleanUserProfile({ ...state.settings, ...updatedProfile, firebaseSyncDisabled: false, currency: finalCurrency }, u.email || '', state.tags || [], u.displayName);
        FirebaseService.saveUserProfile(u.uid, cleanProfile).catch(e => console.warn("Failed silent lastActiveAt update:", e));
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
      let isOffline = error.isOffline || 
                       (error.code === 'unavailable') ||
                       !navigator.onLine;
      
      const errMsgRaw = error.message || '';
      if (errMsgRaw) {
        const lowerMsg = errMsgRaw.toLowerCase();
        if (
          lowerMsg.includes('offline') || 
          lowerMsg.includes('unavailable') || 
          lowerMsg.includes('could not reach') ||
          lowerMsg.includes('failed to get document')
        ) {
          isOffline = true;
        }
        try {
          const errJson = JSON.parse(errMsgRaw);
          if (errJson.isOffline) {
            isOffline = true;
          }
          const nestedErr = errJson.error || '';
          if (nestedErr && (
            nestedErr.toLowerCase().includes('offline') || 
            nestedErr.toLowerCase().includes('unavailable') ||
            nestedErr.toLowerCase().includes('could not reach') ||
            nestedErr.toLowerCase().includes('client is offline') ||
            nestedErr.toLowerCase().includes('failed to get document')
          )) {
            isOffline = true;
          }
        } catch (e) {
          // not JSON, normal message
        }
      }
      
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

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Google Drive perfect background synchronization
  useEffect(() => {
    if (state.settings.driveAutoSync && accessToken) {
      const handler = setTimeout(() => {
        DriveService.saveBackup(accessToken, stateRef.current).catch(err => {
          console.warn("Drive auto-sync failed:", err);
        });
      }, 5000); // 5 second debounce
      return () => clearTimeout(handler);
    }
  }, [state, accessToken, state.settings.driveAutoSync]);

  // Scheduled Google Drive Backup Background Worker
  useEffect(() => {
    if (!accessToken || state.settings.backupSchedule === 'none' || !state.settings.backupSchedule) return;
    
    const checkSchedule = async () => {
      const now = new Date();
      const scheduleTime = state.settings.backupTime || '00:00';
      const [hours, minutes] = scheduleTime.split(':').map(Number);
      
      const lastBackupTime = state.settings.lastScheduledBackupTime || 0;
      
      // Calculate next backup time based on lastBackupTime and frequency
      let nextBackupTime = lastBackupTime;
      if (lastBackupTime === 0) {
         // first time, just schedule for today at the given time
         const todayTarget = new Date();
         todayTarget.setHours(hours, minutes, 0, 0);
         if (now.getTime() > todayTarget.getTime()) {
           nextBackupTime = todayTarget.getTime(); // Past time today, run immediately
         } else {
           return;
         }
      } else {
         const lastDate = new Date(lastBackupTime);
         lastDate.setHours(hours, minutes, 0, 0);
         
         if (state.settings.backupSchedule === 'daily') {
           nextBackupTime = lastDate.getTime() + 24 * 60 * 60 * 1000;
         } else if (state.settings.backupSchedule === 'weekly') {
           nextBackupTime = lastDate.getTime() + 7 * 24 * 60 * 60 * 1000;
         }
      }
      
      if (now.getTime() >= nextBackupTime) {
        // Time to backup!
        try {
          await DriveService.saveBackup(accessToken, stateRef.current);
          console.log("Scheduled backup completed at", new Date().toLocaleString());
          // Update last backup time
          setState(s => ({
            ...s,
            settings: {
              ...s.settings,
              lastScheduledBackupTime: now.getTime()
            }
          }));
        } catch (error) {
          console.error("Scheduled backup failed:", error);
        }
      }
    };

    checkSchedule();
    const interval = setInterval(checkSchedule, 60 * 1000); // Check every minute
    
    return () => clearInterval(interval);
  }, [state.settings.backupSchedule, state.settings.backupTime, accessToken, state.settings.lastScheduledBackupTime]);

  const signIn = async () => {
    if (authInProgress) {
      console.warn("Auth operation already in progress.");
      return;
    }
    authInProgress = true;
    clearNotification();
    try {
      if (Capacitor.isNativePlatform()) {
        const { signInWithRedirect } = await import('firebase/auth');
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setAccessToken(credential.accessToken);
      }
    } catch (error: any) {
      if (error.message && error.message.includes("operation-not-supported")) {
        const { signInWithRedirect } = await import('firebase/auth');
        await signInWithRedirect(auth, googleProvider);
      } else {
        showNotification("Sign-In Error", error.message);
      }
    } finally {
      authInProgress = false;
    }
  };

  const connectGoogleDrive = async () => {
    if (authInProgress) {
      console.warn("Auth operation already in progress.");
      return;
    }
    authInProgress = true;
    clearNotification();
    try {
      if (Capacitor.isNativePlatform()) {
        const { signInWithRedirect } = await import('firebase/auth');
        await signInWithRedirect(auth, googleDriveProvider);
        return;
      }
      const result = await signInWithPopup(auth, googleDriveProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setAccessToken(credential.accessToken);
        addToast("Successfully linked Google Drive and granted backup authorization!", "success", 5000, "Google Drive Linked");
      } else {
        showNotification("Drive Connection Error", "Did not receive access token from Google.");
      }
    } catch (error: any) {
      if (error.message && error.message.includes("operation-not-supported")) {
        const { signInWithRedirect } = await import('firebase/auth');
        await signInWithRedirect(auth, googleDriveProvider);
      } else {
        showNotification("Drive Connection Error", error.message);
      }
    } finally {
      authInProgress = false;
    }
  };

  const signInWithFacebook = async () => {
    if (authInProgress) {
      console.warn("Auth operation already in progress.");
      return;
    }
    authInProgress = true;
    clearNotification();
    try {
      if (Capacitor.isNativePlatform()) {
        const { signInWithRedirect } = await import('firebase/auth');
        await signInWithRedirect(auth, facebookProvider);
        return;
      }
      const result = await signInWithPopup(auth, facebookProvider);
      // Facebook access token is not used for Google Drive, so we don't set the local accessToken state here
    } catch (error: any) {
      if (error.message && error.message.includes("operation-not-supported")) {
        const { signInWithRedirect } = await import('firebase/auth');
        await signInWithRedirect(auth, facebookProvider);
      } else {
        showNotification("Sign-In Error", error.message);
      }
    } finally {
      authInProgress = false;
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

  const getReadableAuthError = (error: any): string => {
    const code = error?.code || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'This email address is already in use by another account. Try signing in instead, or reset your password.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Your password is too weak. It must be at least 6 characters long.';
      case 'auth/wrong-password':
        return 'Incorrect password. Please verify and try again, or reset it.';
      case 'auth/user-not-found':
        return 'No account exists with this email address. Please register a new account.';
      case 'auth/user-disabled':
        return 'This user account has been disabled. Please contact support.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-up is currently disabled. Please contact the administrator.';
      case 'auth/too-many-requests':
        return 'Too many safe checks. Access to this account has been temporarily disabled. Please reset your password or try again later.';
      case 'auth/network-request-failed':
        return 'Network error! Please check your internet connection and try again.';
      case 'auth/popup-closed-by-user':
        return 'The login popup was closed. Please try again.';
      default: {
        const msg = error?.message || '';
        if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found') || msg.includes('INVALID_LOGIN_CREDENTIALS')) {
          return 'Invalid credentials. Please double-check your email and password, or create a new account.';
        }
        return msg || 'An unexpected authentication error occurred. Please try again.';
      }
    }
  };

  const signInWithPassword = async (email: string, password: string) => {
    clearNotification();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      addToast("Welcome back! Signed in successfully.", "success", 4000, "Signed In");
    } catch (error: any) {
      const friendlyMessage = getReadableAuthError(error);
      showNotification("Sign-In Error", friendlyMessage);
      throw error;
    }
  };

  const signUpWithPassword = async (email: string, password: string) => {
    clearNotification();
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      addToast("Account created successfully! Welcome to MyExpense.", "success", 4000, "Account Created");
    } catch (error: any) {
      const friendlyMessage = getReadableAuthError(error);
      showNotification("Registration Error", friendlyMessage);
      throw error;
    }
  };

  const executeSendPasswordResetEmail = async (email: string) => {
    clearNotification();
    try {
      await sendPasswordResetEmail(auth, email);
      addToast("Check your inbox! Password reset link sent successfully.", "success", 5000, "Email Sent");
    } catch (error: any) {
      const friendlyMessage = getReadableAuthError(error);
      showNotification("Reset Link Failure", friendlyMessage);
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
      FirebaseService.saveDocument(`users/${user.uid}/transactions`, id, updates).catch(err => {
        console.warn("Background Sync: save transaction failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
  };

  const deleteTransaction = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/transactions`, id).catch(err => {
        console.warn("Background Sync: delete transaction failed during silent push", err);
      });
    }
    setState(s => ({ ...s, transactions: s.transactions.filter(t => t.id !== id) }));
  };
  
  const bulkDeleteTransactions = (ids: string[]) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      ids.forEach(id => FirebaseService.deleteDocument(`users/${user.uid}/transactions`, id).catch(err => {
        console.warn("Background Sync: bulk delete transaction failed during silent push", err);
      }));
    }
    setState(s => ({ 
      ...s, 
      transactions: s.transactions.filter(t => !ids.includes(t.id)) 
    }));
  };

  const bulkUpdateTransactions = (ids: string[], updates: Partial<Transaction>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      ids.forEach(id => FirebaseService.saveDocument(`users/${user.uid}/transactions`, id, updates).catch(err => {
        console.warn("Background Sync: bulk update transaction failed during silent push", err);
      }));
    }
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => ids.includes(t.id) ? { ...t, ...updates } : t)
    }));
  };

  const addGoal = (g: Omit<Goal, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    const goalWithContributions = { ...g, contributions: g.contributions || [] };
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/goals`, newId, goalWithContributions).catch(err => {
        console.warn("Background Sync: add goal failed during silent push", err);
      });
    } else {
      const newG = { ...goalWithContributions, id: newId } as Goal;
      setState(s => ({ ...s, goals: [...s.goals, newG] }));
    }
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/goals`, id, updates).catch(err => {
        console.warn("Background Sync: update goal failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      goals: s.goals.map(g => g.id === id ? { ...g, ...updates } as Goal : g)
    }));
  };

  const deleteGoal = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/goals`, id).catch(err => {
        console.warn("Background Sync: delete goal failed during silent push", err);
      });
    }
    setState(s => ({ ...s, goals: s.goals.filter(g => g.id !== id) }));
  };

  const addRecurring = (r: Omit<RecurringTransaction, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/recurring_transactions`, newId, r).catch(err => {
        console.warn("Background Sync: add recurring failed during silent push", err);
      });
    } else {
      const newR = { ...r, id: newId } as RecurringTransaction;
      setState(s => ({ ...s, recurring: [...s.recurring, newR] }));
    }
  };

  const updateRecurring = (id: string, updates: Partial<RecurringTransaction>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/recurring_transactions`, id, updates).catch(err => {
        console.warn("Background Sync: update recurring failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      recurring: s.recurring.map(r => r.id === id ? { ...r, ...updates } as RecurringTransaction : r)
    }));
  };

  const deleteRecurring = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/recurring_transactions`, id).catch(err => {
        console.warn("Background Sync: delete recurring failed during silent push", err);
      });
    }
    setState(s => ({ ...s, recurring: s.recurring.filter(r => r.id !== id) }));
  };

  const addNetWorthSnapshot = (snapshot: Omit<NetWorthSnapshot, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/net_worth`, newId, snapshot).catch(err => {
        console.warn("Background Sync: add net worth snapshot failed during silent push", err);
      });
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
      curState.tags || [],
      user?.displayName || auth.currentUser?.displayName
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
          FirebaseService.saveUserProfile(user.uid, dbUpdates).catch(err => {
            console.warn("Background Sync: save user profile failed during silent push", err);
          });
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
      FirebaseService.saveDocument(`users/${user.uid}/categories`, id, updates).catch(err => {
        console.warn("Background Sync: update category failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      categories: s.categories.map(c => c.id === id ? { ...c, ...updates } : c)
    }));
  };

  const addCategory = (cat: Omit<Category, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 11);
    const newCat = { ...cat, id };
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/categories`, id, newCat).catch(err => {
        console.warn("Background Sync: add category failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      categories: [...s.categories, newCat]
    }));
  };

  const deleteCategory = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/categories`, id).catch(err => {
        console.warn("Background Sync: delete category failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      categories: s.categories.filter(c => c.id !== id)
    }));
  };

  const setAllState = (newState: AppState) => {
    setState(newState);
    if (user && !newState.settings.firebaseSyncDisabled) {
      pushLocalDataToFirebase(user.uid, newState).catch(err => {
        console.warn("Background Sync: bulk state push failed during setAllState", err);
      });
    }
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
        FirebaseService.saveUserProfile(user.uid, { tags: newTags }).catch(err => {
          console.warn("Background Sync: save tags failed during silent push", err);
        });
      }
      setState(s => ({ ...s, tags: newTags }));
    }
  };

  const removeTag = (tag: string) => {
    const newTags = (state.tags || []).filter(t => t !== tag);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveUserProfile(user.uid, { tags: newTags }).catch(err => {
        console.warn("Background Sync: save tags failed during silent push", err);
      });
    }
    setState(s => ({ ...s, tags: newTags }));
  };

  const addTaxReminder = (r: Omit<TaxReminder, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/tax_reminders`, newId, r).catch(err => {
        console.warn("Background Sync: add tax reminder failed during silent push", err);
      });
    } else {
      const newR = { ...r, id: newId } as TaxReminder;
      setState(s => ({ ...s, taxReminders: [newR, ...(s.taxReminders || [])] }));
    }
  };

  const updateTaxReminder = (id: string, updates: Partial<TaxReminder>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/tax_reminders`, id, updates).catch(err => {
        console.warn("Background Sync: update tax reminder failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      taxReminders: (s.taxReminders || []).map(r => r.id === id ? { ...r, ...updates } : r)
    }));
  };

  const deleteTaxReminder = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/tax_reminders`, id).catch(err => {
        console.warn("Background Sync: delete tax reminder failed during silent push", err);
      });
    }
    setState(s => ({ ...s, taxReminders: (s.taxReminders || []).filter(r => r.id !== id) }));
  };

  const updateExchangeRates = (rates: ExchangeRate[]) => {
    setState(s => ({ ...s, exchangeRates: rates }));
  };
  
  const addLoan = (l: Omit<Loan, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/loans`, newId, l).catch(err => {
        console.warn("Background Sync: add loan failed during silent push", err);
      });
    } else {
      const newL = { ...l, id: newId } as Loan;
      setState(s => ({ ...s, loans: [...(s.loans || []), newL] }));
    }
  };

  const updateLoan = (id: string, updates: Partial<Loan>) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.saveDocument(`users/${user.uid}/loans`, id, updates).catch(err => {
        console.warn("Background Sync: update loan failed during silent push", err);
      });
    }
    setState(s => ({
      ...s,
      loans: (s.loans || []).map(l => l.id === id ? { ...l, ...updates } : l)
    }));
  };

  const deleteLoan = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/loans`, id).catch(err => {
        console.warn("Background Sync: delete loan failed during silent push", err);
      });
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
      FirebaseService.saveDocument(`users/${user.uid}/loan_repayments`, newId, r).catch(err => {
        console.warn("Background Sync: add loan repayment failed during silent push", err);
      });
    } else {
      const newR = { ...r, id: newId } as LoanRepayment;
      setState(s => ({ ...s, loanRepayments: [...(s.loanRepayments || []), newR] }));
    }
  };

  // Background fetch for exchange rates
  useEffect(() => {
    if (CurrencyService.shouldRefresh(state.exchangeRates)) {
      CurrencyService.fetchRates().then(rates => {
        setState(s => ({ ...s, exchangeRates: rates }));
      }).catch(err => {
        console.warn("Failed to background fetch exchange rates:", err);
      });
    }
  }, []); // Run once on mount

  const deleteLoanRepayment = (id: string) => {
    if (user && !state.settings.firebaseSyncDisabled) {
      FirebaseService.deleteDocument(`users/${user.uid}/loan_repayments`, id).catch(err => {
        console.warn("Background Sync: delete loan repayment failed during silent push", err);
      });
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

  const getAvailableBackups = async () => {
    if (!accessToken) {
      throw new Error("Authentication token missing.");
    }
    return await DriveService.getAvailableBackups(accessToken);
  };

  const loadBackupPreview = async (fileId?: string) => {
    if (!accessToken) {
      throw new Error("Authentication token missing.");
    }
    return await DriveService.loadBackup(accessToken, fileId);
  };

  const restoreFromDrive = async (fileId?: string) => {
    if (!accessToken) {
      showNotification("Restore Failed", "Authentication token missing. Please sign in again.");
      return;
    }
    try {
      const data = await DriveService.loadBackup(accessToken, fileId);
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

  const isAdmin = !!(user?.email && ['nargis.online2026@gmail.com', 'learningbd07@gmail.com', 'm.shorif2016@gmail.com', 'shorif001177@gmail.com'].includes(user.email.toLowerCase()));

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
      enableLocalMode,
      isAdsEnabled,
      toggleAds,
      adNetwork,
      toggleAdNetwork,
      adMode,
      toggleAdMode,
      admobTestUnitId,
      admobRealUnitId,
      applovinTestUnitId,
      applovinRealUnitId,
      metaTestUnitId,
      metaRealUnitId,
      updateAdUnitIds,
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
      sendPasswordResetEmail: executeSendPasswordResetEmail,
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
      updateRecurring,
      deleteRecurring,
      addNetWorthSnapshot,
      updateSettings,
      updateCategory,
      addCategory,
      deleteCategory,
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
      getAvailableBackups,
      loadBackupPreview,
      connectGoogleDrive,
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
