import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppState, Transaction, Goal, RecurringTransaction, NetWorthSnapshot, Category, HouseholdMember, TaxReminder, ExchangeRate, Loan, LoanRepayment } from '../types';
import { StorageService } from '../services/storageService';
import { auth, googleProvider, facebookProvider, appleProvider } from '../lib/firebase';
import { User, onAuthStateChanged, signInWithPopup, signInWithEmailLink, isSignInWithEmailLink, sendSignInLinkToEmail, signOut } from 'firebase/auth';
import { FirebaseService } from '../services/FirebaseService';
import { DriveService } from '../services/driveService';
import { GoogleAuthProvider } from 'firebase/auth';

interface AppContextType extends AppState {
  user: User | null;
  loading: boolean;
  notificationError: string | null;
  notificationTitle: string | null;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signInWithApple: () => Promise<void>;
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
  accessToken: string | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(StorageService.load());
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [notificationTitle, setNotificationTitle] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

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
      let email = window.localStorage.getItem('emailForSignIn');
      if (!email) {
        email = window.prompt('Please provide your email for confirmation');
      }
      if (email) {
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
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const syncProfile = async (u: User) => {
    try {
      const profile = await FirebaseService.getUserProfile(u.uid);
      
      const currentCurrency = state.settings.currency;

      if (profile) {
        setState(s => ({ 
          ...s, 
          settings: { 
            ...s.settings, 
            ...profile,
            currency: profile.currency || currentCurrency
          } as any,
          tags: profile.tags || s.tags || []
        }));
        
        if (!profile.currency) {
          await FirebaseService.saveUserProfile(u.uid, { currency: currentCurrency });
        }
      } else {
        // If we got null, it might be a new user OR we are offline and it's not in cache.
        // We check navigator.onLine as a heuristic.
        if (navigator.onLine) {
          // First time login - initialize profile and categories
          await FirebaseService.saveUserProfile(u.uid, { 
            ...state.settings, 
            email: u.email || '',
            tags: state.tags || []
          });

          // Initialize default categories in Firestore if they don't exist
          for (const cat of state.categories) {
            const { id, ...data } = cat;
            await FirebaseService.saveDocument(`users/${u.uid}/categories`, id, data);
          }
        } else {
          console.log("App is offline, skipping initial profile sync/init.");
        }
      }
    } catch (error: any) {
      // Check for offline error
      const isOffline = error.isOffline || 
                       (error.code === 'unavailable') ||
                       (error.message && error.message.toLowerCase().includes('offline')) ||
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

  // Firebase Subscriptions
  useEffect(() => {
    if (!user) return;

    const unsubT = FirebaseService.subscribeToCollection(`users/${user.uid}/transactions`, (transactions) => {
      setState(s => ({ ...s, transactions: transactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()) }));
    });
    const unsubG = FirebaseService.subscribeToCollection(`users/${user.uid}/goals`, (goals) => {
      setState(s => ({ ...s, goals }));
    });
    const unsubR = FirebaseService.subscribeToCollection(`users/${user.uid}/recurring_transactions`, (recurring) => {
      setState(s => ({ ...s, recurring }));
    });
    const unsubN = FirebaseService.subscribeToCollection(`users/${user.uid}/net_worth`, (netWorthSnapshots) => {
      setState(s => ({ ...s, netWorthSnapshots }));
    });
    const unsubL = FirebaseService.subscribeToCollection(`users/${user.uid}/loans`, (loans) => {
      setState(s => ({ ...s, loans }));
    });
    const unsubLP = FirebaseService.subscribeToCollection(`users/${user.uid}/loan_repayments`, (loanRepayments) => {
      setState(s => ({ ...s, loanRepayments }));
    });
    const unsubC = FirebaseService.subscribeToCollection(`users/${user.uid}/categories`, (categories) => {
      if (categories.length > 0) {
        setState(s => ({ ...s, categories }));
      }
    });
    const unsubTR = FirebaseService.subscribeToCollection(`users/${user.uid}/tax_reminders`, (taxReminders) => {
      setState(s => ({ ...s, taxReminders }));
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
  }, [user]);

  // Persistent local save if not logged in
  useEffect(() => {
    if (!user) {
      StorageService.save(state);
    }
  }, [state, user]);

  const signIn = async () => {
    clearNotification();
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setAccessToken(credential.accessToken);
      }
    } catch (error: any) {
      showNotification("Sign-In Error", error.message);
    }
  };

  const signInWithFacebook = async () => {
    clearNotification();
    try {
      await signInWithPopup(auth, facebookProvider);
    } catch (error: any) {
      showNotification("Sign-In Error", error.message);
    }
  };

  const signInWithApple = async () => {
    clearNotification();
    try {
      await signInWithPopup(auth, appleProvider);
    } catch (error: any) {
      showNotification("Sign-In Error", error.message);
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
      showNotification("Success", "Magic link sent! Check your email to complete the login.");
    } catch (error: any) {
      showNotification("Sign-In Error", error.message);
    }
  };

  const showNotification = (title: string, message: string) => {
    setNotificationTitle(title);
    setNotificationError(message);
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
      if (user) {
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
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/transactions`, id, updates);
    }
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
  };

  const deleteTransaction = (id: string) => {
    if (user) {
      FirebaseService.deleteDocument(`users/${user.uid}/transactions`, id);
    }
    setState(s => ({ ...s, transactions: s.transactions.filter(t => t.id !== id) }));
  };
  
  const bulkDeleteTransactions = (ids: string[]) => {
    if (user) {
      ids.forEach(id => FirebaseService.deleteDocument(`users/${user.uid}/transactions`, id));
    }
    setState(s => ({ 
      ...s, 
      transactions: s.transactions.filter(t => !ids.includes(t.id)) 
    }));
  };

  const bulkUpdateTransactions = (ids: string[], updates: Partial<Transaction>) => {
    if (user) {
      ids.forEach(id => FirebaseService.saveDocument(`users/${user.uid}/transactions`, id, updates));
    }
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => ids.includes(t.id) ? { ...t, ...updates } : t)
    }));
  };

  const addGoal = (g: Omit<Goal, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/goals`, newId, g);
    } else {
      const newG = { ...g, id: newId } as Goal;
      setState(s => ({ ...s, goals: [...s.goals, newG] }));
    }
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/goals`, id, updates);
    }
    setState(s => ({
      ...s,
      goals: s.goals.map(g => g.id === id ? { ...g, ...updates } as Goal : g)
    }));
  };

  const deleteGoal = (id: string) => {
    if (user) {
      FirebaseService.deleteDocument(`users/${user.uid}/goals`, id);
    }
    setState(s => ({ ...s, goals: s.goals.filter(g => g.id !== id) }));
  };

  const addRecurring = (r: Omit<RecurringTransaction, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/recurring_transactions`, newId, r);
    } else {
      const newR = { ...r, id: newId } as RecurringTransaction;
      setState(s => ({ ...s, recurring: [...s.recurring, newR] }));
    }
  };

  const deleteRecurring = (id: string) => {
    if (user) {
      FirebaseService.deleteDocument(`users/${user.uid}/recurring_transactions`, id);
    }
    setState(s => ({ ...s, recurring: s.recurring.filter(r => r.id !== id) }));
  };

  const addNetWorthSnapshot = (snapshot: Omit<NetWorthSnapshot, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/net_worth`, newId, snapshot);
    } else {
      const newS = { ...snapshot, id: newId };
      setState(s => ({ ...s, netWorthSnapshots: [newS as NetWorthSnapshot, ...s.netWorthSnapshots] }));
    }
  };

  const updateSettings = (updates: Partial<AppState['settings']>) => {
    const newSettings = { ...state.settings, ...updates };
    if (user) {
      FirebaseService.saveUserProfile(user.uid, updates);
    }
    setState(s => ({ ...s, settings: newSettings }));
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
    if (user) {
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
      if (user) {
        FirebaseService.saveUserProfile(user.uid, { tags: newTags });
      }
      setState(s => ({ ...s, tags: newTags }));
    }
  };

  const removeTag = (tag: string) => {
    const newTags = (state.tags || []).filter(t => t !== tag);
    if (user) {
      FirebaseService.saveUserProfile(user.uid, { tags: newTags });
    }
    setState(s => ({ ...s, tags: newTags }));
  };

  const addTaxReminder = (r: Omit<TaxReminder, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/tax_reminders`, newId, r);
    } else {
      const newR = { ...r, id: newId } as TaxReminder;
      setState(s => ({ ...s, taxReminders: [newR, ...(s.taxReminders || [])] }));
    }
  };

  const updateTaxReminder = (id: string, updates: Partial<TaxReminder>) => {
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/tax_reminders`, id, updates);
    }
    setState(s => ({
      ...s,
      taxReminders: (s.taxReminders || []).map(r => r.id === id ? { ...r, ...updates } : r)
    }));
  };

  const deleteTaxReminder = (id: string) => {
    if (user) {
      FirebaseService.deleteDocument(`users/${user.uid}/tax_reminders`, id);
    }
    setState(s => ({ ...s, taxReminders: (s.taxReminders || []).filter(r => r.id !== id) }));
  };

  const updateExchangeRates = (rates: ExchangeRate[]) => {
    setState(s => ({ ...s, exchangeRates: rates }));
  };
  
  const addLoan = (l: Omit<Loan, 'id'>) => {
    const newId = Math.random().toString(36).substring(2, 9);
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/loans`, newId, l);
    } else {
      const newL = { ...l, id: newId } as Loan;
      setState(s => ({ ...s, loans: [...(s.loans || []), newL] }));
    }
  };

  const updateLoan = (id: string, updates: Partial<Loan>) => {
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/loans`, id, updates);
    }
    setState(s => ({
      ...s,
      loans: (s.loans || []).map(l => l.id === id ? { ...l, ...updates } : l)
    }));
  };

  const deleteLoan = (id: string) => {
    if (user) {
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
    if (user) {
      FirebaseService.saveDocument(`users/${user.uid}/loan_repayments`, newId, r);
    } else {
      const newR = { ...r, id: newId } as LoanRepayment;
      setState(s => ({ ...s, loanRepayments: [...(s.loanRepayments || []), newR] }));
    }
  };

  const deleteLoanRepayment = (id: string) => {
    if (user) {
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

  return (
    <AppContext.Provider value={{
      ...state,
      tags: state.tags || [],
      loans: state.loans || [],
      loanRepayments: state.loanRepayments || [],
      user,
      loading,
      notificationError,
      notificationTitle,
      accessToken,
      signIn,
      signInWithEmail,
      signInWithFacebook,
      signInWithApple,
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
      restoreFromDrive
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
