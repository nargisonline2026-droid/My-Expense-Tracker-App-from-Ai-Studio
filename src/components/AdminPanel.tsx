import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../contexts/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, 
  Database, 
  Trash2, 
  Sparkles, 
  CloudLightning, 
  User, 
  Activity, 
  CheckCircle, 
  AlertTriangle, 
  Terminal, 
  WifiOff, 
  Wifi, 
  KeyRound,
  HardDrive,
  Users,
  Clock,
  Search,
  RotateCcw,
  Filter,
  UserCheck,
  LayoutDashboard
} from 'lucide-react';
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } from '../constants';
import { Transaction, Loan, Goal, RecurringTransaction, TaxReminder, AppState } from '../types';
import { ConfirmModal } from './ConfirmModal';

const DEFAULT_SIMULATED_PROFILES = [
  {
    id: 'user_admin_1',
    email: 'nargis.online2026@gmail.com',
    displayName: 'Nargis Online',
    role: 'admin',
    status: 'active',
    lastActiveAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'user_admin_2',
    email: 'learningbd07@gmail.com',
    displayName: 'Learning BD',
    role: 'admin',
    status: 'active',
    lastActiveAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'user_admin_3',
    email: 'm.shorif2016@gmail.com',
    displayName: 'Shorif M',
    role: 'admin',
    status: 'active',
    lastActiveAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'user_admin_4',
    email: 'shorif001177@gmail.com',
    displayName: 'Shorif Admin',
    role: 'admin',
    status: 'active',
    lastActiveAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'user_reg_1',
    email: 'john.doe@example.com',
    displayName: 'John Doe',
    role: 'user',
    status: 'active',
    lastActiveAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'user_reg_2',
    email: 'jane.smith@example.com',
    displayName: 'Jane Smith',
    role: 'user',
    status: 'active',
    lastActiveAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'user_reg_3',
    email: 'alex.jones@example.com',
    displayName: 'Alex Jones',
    role: 'user',
    status: 'disable',
    lastActiveAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export function AdminPanel() {
  const { 
    user, 
    isAdmin,
    addToast,
    transactions,
    categories,
    loans,
    goals,
    recurring,
    taxReminders,
    setAllState,
    isLocalMode,
    enableLocalMode
  } = useApp();

  const [seedingLoading, setSeedingLoading] = useState(false);
  const [quotaSimulated, setQuotaSimulated] = useState(false);

  // Interactive Live simulation roles
  const [simulatedRole, setSimulatedRole] = useState<'admin' | 'user_email' | 'user_guest'>('admin');

  // Real-time user profile list states for admin metrics
  const [profiles, setProfiles] = useState<any[]>([]);
  const [firestoreProfiles, setFirestoreProfiles] = useState<any[]>([]);
  const [simulatedProfiles, setSimulatedProfiles] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('admin_simulated_profiles');
      return saved ? JSON.parse(saved) : DEFAULT_SIMULATED_PROFILES;
    } catch (e) {
      return DEFAULT_SIMULATED_PROFILES;
    }
  });
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  
  const [isClearTransactionsModalOpen, setIsClearTransactionsModalOpen] = useState(false);
  const [isHardResetModalOpen, setIsHardResetModalOpen] = useState(false);
  
  const [userSearchText, setUserSearchText] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'admin' | 'user'>('all');
  const [userActivityFilter, setUserActivityFilter] = useState<'all' | 'online' | 'recent' | 'inactive'>('all');
  const [confirmAction, setConfirmAction] = useState<{ userId: string, action: 'active' | 'disable' | 'delete' } | null>(null);



  useEffect(() => {
    setProfilesLoading(true);
    setProfilesError(null);

    try {
      const usersCol = collection(db, 'users');
      const unsubscribe = onSnapshot(usersCol, (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          const emailLower = (data.email || '').toLowerCase();
          const role = ['nargis.online2026@gmail.com', 'learningbd07@gmail.com', 'm.shorif2016@gmail.com', 'shorif001177@gmail.com'].includes(emailLower) ? 'admin' : 'user';
          
          list.push({
            id: doc.id,
            ...data,
            role,
            displayName: data.displayName || data.email?.split('@')[0] || 'Anonymous User',
            lastActiveAt: data.lastActiveAt || data.createdAt || new Date().toISOString(),
            createdAt: data.createdAt || new Date().toISOString()
          });
        });

        setFirestoreProfiles(list);
        setProfilesLoading(false);
      }, (err: any) => {
        console.warn("Firestore collection list error, fallback to simulation profiles list:", err);
        setProfilesError(err.message || "Failed to connect to direct users node stream.");
        setFirestoreProfiles([]);
        setProfilesLoading(false);
      });

      return () => unsubscribe();
    } catch (e: any) {
      console.warn("Firestore error in AdminPanel:", e);
      setFirestoreProfiles([]);
      setProfilesLoading(false);
    }
  }, []);

  // Merge Firestore users with simulated fallback users dynamically
  useEffect(() => {
    const firestoreEmails = new Set(firestoreProfiles.map(p => (p.email || '').toLowerCase()));
    const mergedList = [...firestoreProfiles];
    
    simulatedProfiles.forEach(sim => {
      if (!firestoreEmails.has((sim.email || '').toLowerCase())) {
        mergedList.push(sim);
      }
    });

    // Sort: Admin first, then by last active timestamp descending
    mergedList.sort((a, b) => {
      if (a.role === 'admin' && b.role !== 'admin') return -1;
      if (a.role !== 'admin' && b.role === 'admin') return 1;
      return new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime();
    });

    setProfiles(mergedList);
  }, [firestoreProfiles, simulatedProfiles]);

  // Compute live user stats & query filters inside AdminPanel memo block
  const { filteredProfiles, stats } = useMemo(() => {
    let list = [...profiles];

    if (userSearchText.trim()) {
      const q = userSearchText.toLowerCase();
      list = list.filter(p => 
        (p.email || '').toLowerCase().includes(q) || 
        (p.displayName || '').toLowerCase().includes(q)
      );
    }

    if (userRoleFilter !== 'all') {
      list = list.filter(p => p.role === userRoleFilter);
    }

    const now = Date.now();
    const fifteenMin = 15 * 60 * 1000;
    const oneDay = 24 * 60 * 60 * 1000;

    if (userActivityFilter !== 'all') {
      list = list.filter(p => {
        const lastActive = new Date(p.lastActiveAt || 0).getTime();
        const diff = now - lastActive;
        if (userActivityFilter === 'online') {
          return diff <= fifteenMin;
        } else if (userActivityFilter === 'recent') {
          return diff > fifteenMin && diff <= oneDay;
        } else {
          return diff > oneDay;
        }
      });
    }

    let onlineCount = 0;
    let recentCount = 0;
    let inactiveCount = 0;
    let totalAdmins = 0;

    profiles.forEach(p => {
      const lastActive = new Date(p.lastActiveAt || 0).getTime();
      const diff = now - lastActive;
      if (diff <= fifteenMin) {
        onlineCount++;
      } else if (diff <= oneDay) {
        recentCount++;
      } else {
        inactiveCount++;
      }

      if (p.role === 'admin') {
        totalAdmins++;
      }
    });

    return {
      filteredProfiles: list,
      stats: {
        total: profiles.length,
        online: onlineCount,
        recent: recentCount,
        inactive: inactiveCount,
        admins: totalAdmins,
        regularUsers: profiles.length - totalAdmins
      }
    };
  }, [profiles, userSearchText, userRoleFilter, userActivityFilter]);

  // Calculate local storage size
  const getLocalStorageSize = () => {
    try {
      const data = localStorage.getItem('myexpense_data');
      if (!data) return '0.00 KB';
      const bytes = new Blob([data]).size;
      return `${(bytes / 1024).toFixed(2)} KB`;
    } catch (e) {
      return 'Unknown';
    }
  };

  // Generate a random ID matching standard constraints
  const generateId = () => Math.random().toString(36).substring(2, 11);

  // Standard Mock Transactions data
  const generateMockTransactions = (count: number): Transaction[] => {
    const types: ('income' | 'expense')[] = ['expense', 'expense', 'expense', 'income', 'expense'];
    const notesList = {
      expense: [
        'Weekly groceries supply from organic supermarket',
        'Fuji Sushi dinner with friends',
        'Monthly high-speed fiber internet subscription',
        'Premium quality dog kibble and cat treats purchase',
        'Uber ride to metropolitan downtown conference center',
        'Prepaid gas station refill premium octane unleaded',
        'Uniqlo casual summer apparel t-shirts and jeans',
        'Cinema admission tickets and popcorn concession combos',
        'Bi-annual checkup dental cleaning and scaling procedure',
        'Renewed cloud workspace suite database developer backup storage'
      ],
      income: [
        'Direct deposit monthly salary payment',
        'Freelance web development frontend contract initial milestone',
        'Consulting advisory honorarium for enterprise cloud migration',
        'Resale transaction for vintage mechanical keyboard'
      ]
    };

    const members = DEFAULT_MEMBERS;
    const activeCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const list: Transaction[] = [];

    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const categoryObj = activeCategories[Math.floor(Math.random() * activeCategories.length)];
      // Set correct category matching type
      let categoryName = categoryObj.name;
      if (type === 'income') {
        categoryName = 'Income';
      } else if (categoryName === 'Income') {
        categoryName = 'Groceries';
      }

      const notesIndex = Math.floor(Math.random() * notesList[type].length);
      const notes = notesList[type][notesIndex];
      const amount = type === 'income' 
        ? parseFloat((Math.random() * 2500 + 500).toFixed(2)) 
        : parseFloat((Math.random() * 120 + 8.50).toFixed(2));

      // Subtract up to 30 days
      const dateOffset = Math.floor(Math.random() * 30);
      const d = new Date();
      d.setDate(d.getDate() - dateOffset);
      const dateStr = d.toISOString().split('T')[0];

      list.push({
        id: generateId(),
        date: dateStr,
        amount,
        category: categoryName,
        memberId: members[Math.floor(Math.random() * members.length)].id,
        notes,
        type,
        paidById: members[0].id,
        comments: [],
        tags: ['Simulation', i % 2 === 0 ? 'Monthly' : 'Discretionary']
      });
    }

    return list;
  };

  // Handle comprehensive seeding
  const handleSeedData = async (isLarge: boolean) => {
    setSeedingLoading(true);
    addToast('Initializing Monte Carlo Simulation Ledger Dataset...', 'info', 1500, 'Seeding State');

    setTimeout(() => {
      try {
        const count = isLarge ? 25 : 8;
        const mockTx = generateMockTransactions(count);
        
        // Mock Loans
        const mockLoans: Loan[] = [
          {
            id: generateId(),
            personName: 'Alex Mercer',
            totalAmount: 150.00,
            type: 'LENT',
            date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            isSettled: false,
            notes: 'Lent for lunch and movie tickets. Alex promising to return on payday.'
          },
          {
            id: generateId(),
            personName: 'Jessica Simpson',
            totalAmount: 320.00,
            type: 'BORROWED',
            date: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            isSettled: false,
            notes: 'Borrowed for mechanical keyboard split kit part purchase.'
          }
        ];

        // Mock Goals
        const mockGoals: Goal[] = [
          {
            id: generateId(),
            name: 'Emergency Buffer Fund',
            target: 5000.00,
            current: 1800.00,
            deadline: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            type: 'savings',
            contributions: [
              { amount: 1000.00, date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], notes: 'Initial fund transfer' },
              { amount: 800.00, date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], notes: 'May allocation' }
            ]
          },
          {
            id: generateId(),
            name: 'Vantage Investment Portfolio',
            target: 12000.00,
            current: 4500.00,
            deadline: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            type: 'savings',
            contributions: [
              { amount: 4500.00, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], notes: 'Long term security growth allocation' }
            ]
          }
        ];

        // Mock Recurring Transaction
        const mockRecurring: RecurringTransaction[] = [
          {
            id: generateId(),
            name: 'Cloud Workspace Subscription',
            amount: 19.99,
            frequency: 'monthly',
            category: 'Subscription',
            nextDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            memberId: DEFAULT_MEMBERS[0].id
          },
          {
            id: generateId(),
            name: 'High-speed Fiber Subscription',
            amount: 54.99,
            frequency: 'monthly',
            category: 'Utilities',
            nextDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            memberId: DEFAULT_MEMBERS[0].id
          }
        ];

        // Mock Tax Reminders
        const mockTaxReminders: TaxReminder[] = [
          {
            id: generateId(),
            title: 'Q2 Estimated Federal Self-Employment Tax filing',
            dueDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            amount: 450.00,
            isPaid: false
          },
          {
            id: generateId(),
            title: 'Annual Municipal Property Assessment Tax reminder',
            dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            amount: 180.00,
            isPaid: false
          }
        ];

        const seededState: AppState = {
          transactions: mockTx,
          categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
          loans: mockLoans,
          loanRepayments: [],
          goals: mockGoals,
          recurring: mockRecurring,
          netWorthSnapshots: [],
          taxReminders: mockTaxReminders,
          exchangeRates: [],
          settings: {
            currency: 'USD',
            theme: 'light',
            members: DEFAULT_MEMBERS,
            taxRates: [],
          },
          tags: ['Simulation', 'Monthly', 'Discretionary', 'Business']
        };

        setAllState(seededState);
        addToast(`Success! Generated ${count} custom ledger transactions, 2 active loans, 2 goal parameters, recurring triggers, and tax reminders.`, 'success', 4000, 'Database Synthesized');
      } catch (err: any) {
        addToast(`Seeding Failure: ${err.message}`, 'error');
      } finally {
        setSeedingLoading(false);
      }
    }, 1200);
  };

  // Pure state flush
  const handleClearTransactionsOnly = () => {
    setIsClearTransactionsModalOpen(true);
  };

  const confirmClearTransactions = () => {
    setAllState({
      transactions: [],
      categories: categories,
      loans: loans,
      loanRepayments: [],
      goals: goals,
      recurring: recurring,
      netWorthSnapshots: [],
      taxReminders: taxReminders,
      exchangeRates: [],
      settings: {
        currency: 'USD',
        theme: 'light',
        members: DEFAULT_MEMBERS,
        taxRates: [],
      },
      tags: []
    });
    addToast('Transactions ledger flushed successfully.', 'warning', 3000, 'State Cleaned');
  };

  const handleHardResetState = () => {
    setIsHardResetModalOpen(true);
  };
  
  const confirmHardResetState = () => {
    localStorage.removeItem('myexpense_data');
    addToast('Hard Reset Activated. Reinitializing default configuration...', 'error', 2500, 'Hard Storage Purged');
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  const handleSimulateQuotaExceeded = () => {
    setQuotaSimulated(true);
    addToast("Quota exceeded for Firestore continuous read/write units.", 'error', 6000, 'Mock Quota Error');
  };

  const triggerTestAlert = (type: 'success' | 'info' | 'warning' | 'error') => {
    const titles = {
      success: 'Atomic Mutation Safe',
      info: 'Simulation Broadcast',
      warning: 'Local Offline Buffer Alert',
      error: 'Firestore Transaction Conflict'
    };
    const messages = {
      success: 'Database record saved. Relational references computed synchronously inside transaction batch.',
      info: 'Continuous web sockets listening on user sandbox nodes.',
      warning: 'Cloud synchronization deferred due to a custom bypass simulation toggle on state configuration.',
      error: 'Permission Denied: Write transaction rejected by Firebase attribute security validation helpers.'
    };
    addToast(messages[type], type, 4500, titles[type]);
  };


  const getAvatarGradient = (email: string) => {
    const s = email || 'user';
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
      hash = s.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = [
      'from-pink-500 to-rose-500 text-white',
      'from-purple-500 to-indigo-500 text-white',
      'from-blue-500 to-sky-500 text-white',
      'from-emerald-500 to-teal-500 text-white',
      'from-amber-500 to-orange-500 text-white',
      'from-violet-500 to-fuchsia-500 text-white'
    ];
    return colors[Math.abs(hash) % colors.length];
  };

  const handleManageUser = (userId: string, action: 'active' | 'disable' | 'delete') => {
    setConfirmAction({ userId, action });
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.userId.startsWith('user_')) {
        // Handle mock users locally
        if (confirmAction.action === 'delete') {
          setSimulatedProfiles(prev => {
            const updated = prev.filter(p => p.id !== confirmAction.userId);
            try {
              localStorage.setItem('admin_simulated_profiles', JSON.stringify(updated));
            } catch (e) {
              console.error(e);
            }
            return updated;
          });
          addToast("User deleted successfully.", "success");
        } else {
          setSimulatedProfiles(prev => {
            const updated = prev.map(p => p.id === confirmAction.userId ? { ...p, status: confirmAction.action } : p);
            try {
              localStorage.setItem('admin_simulated_profiles', JSON.stringify(updated));
            } catch (e) {
              console.error(e);
            }
            return updated;
          });
          addToast(`User marked as ${confirmAction.action} successfully.`, "success");
        }
      } else {
        if (confirmAction.action === 'delete') {
          await deleteDoc(doc(db, 'users', confirmAction.userId));
          addToast("User deleted successfully.", "success");
        } else {
          await updateDoc(doc(db, 'users', confirmAction.userId), {
            status: confirmAction.action
          });
          addToast(`User marked as ${confirmAction.action} successfully.`, "success");
        }
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        console.warn('User management action aborted intentionally.');
        return;
      }
      addToast(`Error managing user: ${e.message}`, "error");
    } finally {
      setConfirmAction(null);
    }
  };

  return (
    <div id="admin-panel-view" className="max-w-5xl mx-auto w-full px-4 sm:px-6 space-y-4 md:space-y-6 pb-12 font-sans h-full min-h-full flex flex-col">
      {/* Page Header */}
      <div className="hidden flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-surface-205 pb-6">
        <div className="space-y-1">
          <h2 className="text-3xl md:text-4xl font-extrabold text-surface-900 tracking-tight flex items-center gap-3">
            <Shield className="text-primary w-9 h-9 shrink-0" />
            <span className="hidden">Manage Platform Users</span>
          </h2>
        </div>
      </div>

      {/* CORE REQUEST COMPLIANCE: USER BASE METRICS & REAL-TIME ACTIVITY MONITOR */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-3 text-surface-900">
            <Users size={22} className="text-primary shrink-0" />
            <div>
              <h3 className="text-xl font-bold tracking-tight">Manage Users</h3>
            </div>
          </div>
          
          <div className="text-[10px] text-surface-400 font-bold uppercase tracking-wider bg-surface-100 hover:bg-surface-200 px-3 py-1.5 rounded-xl cursor-help transition-all flex items-center gap-1">
            <Clock size={12} />
            <span>Updates dynamically on changes</span>
          </div>
        </div>

        {/* METRIC BADGE STATS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          
          {/* Total Created Accounts */}
          <div className="rounded-2xl p-3 md:p-4 flex flex-col justify-between hover:scale-[1.02] transition-all bg-gradient-to-br from-[#4A1DFF] to-[#3B66FF] border-none text-white shadow-lg shadow-blue-500/30">
            <div className="flex items-center justify-between">
              <span className="text-[9px] md:text-[10px] text-white font-bold uppercase tracking-widest leading-none font-mono">Total Users</span>
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-white/20 text-white flex items-center justify-center">
                <Users size={14} />
              </div>
            </div>
            <div className="mt-2 md:mt-4">
              <p className="text-xl md:text-2xl font-black text-white leading-tight">{stats.total}</p>
              <p className="text-[8px] md:text-[10px] text-white/80 font-medium mt-0.5">Database profiles</p>
            </div>
          </div>

          {/* Active Now / Online */}
          <div className="rounded-2xl p-3 md:p-4 flex flex-col justify-between hover:scale-[1.02] transition-all bg-gradient-to-br from-[#00b894] to-[#00cec9] border-none text-white shadow-lg shadow-emerald-500/30">
            <div className="flex items-center justify-between">
              <span className="text-[9px] md:text-[10px] text-white font-bold uppercase tracking-widest leading-none font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span>Active</span>
              </span>
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-white/20 text-white flex items-center justify-center">
                <UserCheck size={14} />
              </div>
            </div>
            <div className="mt-2 md:mt-4">
              <p className="text-xl md:text-2xl font-black text-white leading-tight">{stats.online}</p>
              <p className="text-[8px] md:text-[10px] text-white/80 font-medium mt-0.5">Last 15 minutes</p>
            </div>
          </div>

          {/* Recently Active */}
          <div className="rounded-2xl p-3 md:p-4 flex flex-col justify-between hover:scale-[1.02] transition-all bg-gradient-to-br from-[#f39c12] to-[#e67e22] border-none text-white shadow-lg shadow-amber-500/30">
            <div className="flex items-center justify-between">
              <span className="text-[9px] md:text-[10px] text-white font-bold uppercase tracking-widest leading-none font-mono">Today</span>
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-white/20 text-white flex items-center justify-center">
                <Clock size={14} />
              </div>
            </div>
            <div className="mt-2 md:mt-4">
              <p className="text-xl md:text-2xl font-black text-white leading-tight">{stats.recent}</p>
              <p className="text-[8px] md:text-[10px] text-white/80 font-medium mt-0.5">Within 24 hours</p>
            </div>
          </div>

          {/* Administrators badge */}
          <div className="rounded-2xl p-3 md:p-4 flex flex-col justify-between hover:scale-[1.02] transition-all bg-gradient-to-br from-[#6c5ce7] to-[#a29bfe] border-none text-white shadow-lg shadow-indigo-500/30">
            <div className="flex items-center justify-between">
              <span className="text-[9px] md:text-[10px] text-white font-bold uppercase tracking-widest leading-none font-mono">Admins</span>
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-white/20 text-white flex items-center justify-center">
                <Shield size={14} />
              </div>
            </div>
            <div className="mt-2 md:mt-4">
              <p className="text-xl md:text-2xl font-black text-white leading-tight">{stats.admins}</p>
              <p className="text-[8px] md:text-[10px] text-white/80 font-medium mt-0.5">Verify matches</p>
            </div>
          </div>

        </div>

        {/* INTERACTIVE CONTROLS: SEARCH & FILTER BAR */}
        <div className="rounded-2xl bg-surface-50 dark:bg-surface-100 p-2 md:p-3 space-y-2 md:space-y-3 border border-surface-200 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
            
            {/* Search inputs */}
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={userSearchText}
                onChange={(e) => setUserSearchText(e.target.value)}
                placeholder="Search accounts..."
                className="w-full h-9 pl-9 pr-3 bg-white dark:bg-surface-200 border border-surface-200 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none rounded-xl text-[11px] md:text-xs font-semibold text-surface-800 placeholder-surface-400 transition-all shadow-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              {/* Role Filter dropdown */}
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value as any)}
                className="h-9 px-2 md:px-3 bg-white dark:bg-surface-200 border border-surface-200 focus:border-primary focus:outline-none rounded-xl text-[10px] md:text-xs font-bold text-surface-700 cursor-pointer shadow-sm flex-1 md:flex-none"
              >
                <option value="all">All Roles</option>
                <option value="user">Regular User</option>
                <option value="admin">Admins</option>
              </select>

              {/* Activity query dropdown */}
              <select
                value={userActivityFilter}
                onChange={(e) => setUserActivityFilter(e.target.value as any)}
                className="h-9 px-2 md:px-3 bg-white dark:bg-surface-200 border border-surface-200 focus:border-primary focus:outline-none rounded-xl text-[10px] md:text-xs font-bold text-surface-700 cursor-pointer shadow-sm flex-1 md:flex-none"
              >
                <option value="all">Any Activity</option>
                <option value="online">Online (15m)</option>
                <option value="recent">Recent (24h)</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Reset queries buttons */}
            {(userSearchText || userRoleFilter !== 'all' || userActivityFilter !== 'all') && (
              <button
                onClick={() => {
                  setUserSearchText('');
                  setUserRoleFilter('all');
                  setUserActivityFilter('all');
                  addToast("Cleared searching filter query!", "info", 1500, "Reset queries");
                }}
                className="h-9 px-3 bg-surface-200 hover:bg-surface-300 text-surface-700 border border-surface-300 rounded-xl text-[10px] md:text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}

          </div>

          {/* Warning / Error display if stream has permissions denial or fails */}
          {profilesError && !isLocalMode && (
            <div className="p-3 bg-rose-600/10 text-rose-600 border border-rose-200/35 rounded-2xl text-xs font-medium flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0 animate-bounce" />
              <span>
                Note: Direct Firestore user collection list stream failed. Showing simulated dataset list. Error debug: <strong>{profilesError}</strong>
              </span>
            </div>
          )}

          {/* DYNAMIC USER DATAGRID */}
          <div className="overflow-hidden rounded-3xl border border-surface-200/60 bg-white dark:bg-surface-100 shadow-sm transition-all flex-1 flex flex-col min-h-[300px]">
            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse font-sans">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-surface-50 dark:bg-surface-200/45 border-b border-surface-250/50">
                    <th className="p-2 md:p-4 text-[10px] font-extrabold text-surface-450 uppercase tracking-widest font-mono">Account Holder Profile</th>
                    <th className="p-2 md:p-4 text-[10px] font-extrabold text-surface-450 uppercase tracking-widest font-mono">Status</th>
                    <th className="p-2 md:p-4 text-[10px] font-extrabold text-surface-450 uppercase tracking-widest font-mono text-right font-mono">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-200/40 dark:divide-surface-200/20">
                  {filteredProfiles.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-xs text-surface-500 font-semibold uppercase tracking-wider font-mono">
                        No accounts matches the filter query selectors.
                      </td>
                    </tr>
                  ) : (
                    filteredProfiles.map((p) => {
                      const lastActive = new Date(p.lastActiveAt || 0).getTime();
                      const timeDiff = Date.now() - lastActive;
                      const isOnline = timeDiff <= 15 * 60 * 1000;
                      const isRecent = timeDiff > 15 * 60 * 1000 && timeDiff <= 24 * 60 * 60 * 1000;
                      
                      return (
                        <tr 
                          key={p.id}
                          className="hover:bg-surface-50/60 transition-colors text-surface-900"
                        >
                          {/* Profile block */}
                          <td className="p-2 md:p-4">
                            <div className="flex items-center gap-2 md:gap-3">
                              <div className={`w-8 h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-br ${getAvatarGradient(p.email)} flex items-center justify-center text-xs font-black uppercase shadow-sm shrink-0 text-white`}>
                                {(p.displayName || p.email || 'U').charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs md:text-sm font-black text-surface-900 leading-none truncate">{p.displayName}</p>
                                <p className="text-[9px] md:text-[10px] font-mono text-surface-400 font-bold mt-1 leading-none truncate">{p.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* Interactive & Account status */}
                          <td className="p-2 md:p-4">
                            <div className="flex flex-col gap-1.5 md:gap-2 items-start">
                              {/* Account status badge */}
                              {p.status === 'disable' ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 md:px-2 bg-amber-100 text-amber-700 rounded-md text-[8px] md:text-[9px] font-extrabold uppercase tracking-wider border border-amber-200">
                                  Disabled
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 md:px-2 bg-emerald-100 text-emerald-700 rounded-md text-[8px] md:text-[9px] font-extrabold uppercase tracking-wider border border-emerald-200">
                                  Active
                                </span>
                              )}
                              
                              {/* Interactive status dot */}
                              {isOnline ? (
                                <span className="inline-flex items-center gap-1 md:gap-1.5 px-1.5 py-0.5 md:px-2.5 md:py-1 bg-emerald-50 text-emerald-600 rounded-full text-[8px] md:text-[9px] font-extrabold uppercase tracking-wider border border-emerald-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                  <span>Online</span>
                                </span>
                              ) : isRecent ? (
                                <span className="inline-flex items-center gap-1 md:gap-1.5 px-1.5 py-0.5 md:px-2.5 md:py-1 bg-amber-50 text-amber-600 rounded-full text-[8px] md:text-[9px] font-extrabold uppercase tracking-wider border border-amber-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                  <span>Today</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 md:gap-1.5 px-1.5 py-0.5 md:px-2.5 md:py-1 bg-surface-100 text-surface-600 rounded-full text-[8px] md:text-[9px] font-extrabold uppercase tracking-wider border border-surface-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-surface-400 shrink-0" />
                                  <span>Offline</span>
                                </span>
                              )}
                            </div>
                          </td>

                          {/* actions actions */}
                          <td className="p-2 md:p-4 text-right">
                            <div className="flex items-center justify-end gap-1 md:gap-2">
                                {p.role === 'admin' ? (
                                  <span className="px-2 py-1 md:px-2.5 bg-indigo-100 text-indigo-700 rounded-lg text-[8px] md:text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-1 border border-indigo-200">
                                    <Shield size={10} />
                                    <span className="hidden sm:inline">Admin Account</span>
                                    <span className="sm:hidden">Admin</span>
                                  </span>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-end gap-1 md:gap-1.5">
                                    {p.status === 'disable' && (
                                      <button onClick={() => handleManageUser(p.id, 'active')} className="px-2 py-1 bg-emerald-500 text-white hover:bg-emerald-600 rounded-md text-[9px] md:text-[10px] font-bold shadow-sm transition-colors active:scale-95">Activate</button>
                                    )}
                                    {p.status !== 'disable' && (
                                      <button onClick={() => handleManageUser(p.id, 'disable')} className="px-2 py-1 bg-amber-500 text-white hover:bg-amber-600 rounded-md text-[9px] md:text-[10px] font-bold shadow-sm transition-colors active:scale-95">Disable</button>
                                    )}
                                    <button onClick={() => handleManageUser(p.id, 'delete')} className="px-2 py-1 bg-red-600 text-white hover:bg-red-700 rounded-md text-[9px] md:text-[10px] font-bold shadow-sm transition-colors active:scale-95">Delete</button>
                                  </div>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {/* table footer */}
            <div className="p-4 bg-surface-50 dark:bg-surface-200/55 border-t border-surface-200/60 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-[10px] text-surface-500 font-extrabold uppercase tracking-widest font-mono">
              <span>Displaying {filteredProfiles.length} of {profiles.length} total registered accounts</span>
              <span className="text-[9px] text-surface-400">UTC Lookup Timestamp: {new Date().toISOString()}</span>
            </div>
          </div>

        </div>
      </section>



      {/* Database Diagnostic Overview */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-surface-900 px-1">
          <Activity size={18} className="text-primary shrink-0" />
          <h3 className="text-base md:text-lg font-black tracking-tight">System State & Storage Diagnostics</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
          <div className="p-4 bg-surface-100 dark:bg-surface-200/30 rounded-2xl border border-surface-250 flex items-center gap-3 shadow-xs hover:border-surface-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Database size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider leading-none">Transactions</p>
              <p className="text-xl font-extrabold text-surface-900 mt-1 tracking-tight leading-none">{transactions.length}</p>
              <p className="text-[8px] font-semibold text-surface-400 mt-1 leading-none truncate">Entries Registered</p>
            </div>
          </div>

          <div className="p-4 bg-surface-100 dark:bg-surface-200/30 rounded-2xl border border-surface-250 flex items-center gap-3 shadow-xs hover:border-surface-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <HardDrive size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider leading-none">Storage Size</p>
              <p className="text-xl font-extrabold text-surface-900 mt-1 tracking-tight leading-none">{getLocalStorageSize()}</p>
              <p className="text-[8px] font-semibold text-surface-400 mt-1 leading-none truncate">Local Sandbox Payload</p>
            </div>
          </div>

          <div className="p-4 bg-surface-100 dark:bg-surface-200/30 rounded-2xl border border-surface-250 flex items-center gap-3 shadow-xs hover:border-surface-300 transition-all">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isLocalMode ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              {isLocalMode ? <WifiOff size={18} /> : <Wifi size={18} />}
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider leading-none">Network Routing</p>
              <p className="text-base font-extrabold text-surface-900 mt-1 tracking-tight leading-none truncate">
                {isLocalMode ? 'Local Isolated' : 'Live Sync Active'}
              </p>
              <p className="text-[8px] font-semibold text-surface-400 mt-1 leading-none truncate font-mono">Continuous Firebase Node</p>
            </div>
          </div>
        </div>
      </section>

      {/* Mock Ledger Simulation Engine */}
      <section className="space-y-6 hidden">
        <div className="flex items-center gap-3 text-surface-900 px-1">
          <Terminal size={20} className="text-primary" />
          <h3 className="text-xl font-bold tracking-tight">State Seeding & Ledger Simulation Engine</h3>
        </div>

        <div className="card-professional p-8 space-y-6">
          <p className="text-sm font-medium text-surface-500 max-w-xl">
            Populate browser databases with high-fidelity, balanced ledger data to fully test dashboards, splitting workflows, loan parameters, goals computations, and tax assessment views in active development.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={() => handleSeedData(false)}
              disabled={seedingLoading}
              className="btn-primary flex items-center justify-center gap-2"
            >
              <Sparkles size={16} className={seedingLoading ? "animate-spin" : ""} />
              <span>Seed Basic Sandbox Ledger</span>
            </button>

            <button
              onClick={() => handleSeedData(true)}
              disabled={seedingLoading}
              className="btn-secondary flex items-center justify-center gap-2 !border-primary/30 !text-primary hover:!bg-primary/5"
            >
              <Sparkles size={16} className={seedingLoading ? "animate-spin" : ""} />
              <span>Seed Comprehensive Ledger Panel</span>
            </button>
          </div>

          <div className="border-t border-surface-200 pt-6 space-y-4">
            <p className="text-[10px] font-bold text-danger uppercase tracking-widest">Wipe Data & Memory Destructive Controls</p>
            
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleClearTransactionsOnly}
                className="px-4 py-2 bg-danger/10 text-danger border border-danger/20 rounded-xl hover:bg-danger hover:text-white font-semibold text-xs transition-all flex items-center gap-2"
              >
                <Trash2 size={14} />
                <span>Flush Ledger Transactions Only</span>
              </button>

              <button
                onClick={handleHardResetState}
                className="px-4 py-2 bg-danger text-white rounded-xl hover:bg-red-700 font-extrabold text-xs transition-all flex items-center gap-2 shadow-md shadow-danger/10"
              >
                <CloudLightning size={14} />
                <span>Hard Storage System Factory Wipe</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cloud Security & Auth Context */}
      <section className="space-y-6 hidden">
        <div className="flex items-center gap-3 text-surface-900 px-1">
          <KeyRound size={20} className="text-primary" />
          <h3 className="text-xl font-bold tracking-tight">Active Firebase Authentication context</h3>
        </div>

        <div className="card-professional !p-0 overflow-hidden divide-y divide-surface-200">
          <div className="p-8 flex items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="text-lg font-bold text-surface-900 tracking-tight flex items-center gap-2">
                <User size={18} className="text-surface-400" />
                <span>Private Identity Token Context</span>
              </p>
              <p className="text-[11px] text-surface-500 font-medium">Attributes returned by Google Authentication payload mapping system.</p>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wide border ${
                user ? 'bg-success/10 text-success border-success/20' : 'bg-surface-200 text-surface-500 border-surface-300'
              }`}>
                {user ? <CheckCircle size={10} /> : <AlertTriangle size={10} />}
                <span>{user ? 'Authenticated Node' : 'Unauthenticated Sandbox'}</span>
              </span>
            </div>
          </div>

          <div className="p-8 space-y-6 bg-surface-50/50">
            {user ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                <div>
                  <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest font-mono">Registered User Email</p>
                  <p className="text-sm font-mono font-bold text-surface-900 mt-1">{user.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest font-mono font-semibold">UID hash lookup identifier</p>
                  <p className="text-xs font-mono text-surface-500 break-all mt-1">{user.uid}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Metadata Replication Code</p>
                  <p className="text-xs font-mono text-emerald-600 font-bold mt-1">IS_ADMIN_ACCOUNT: YES (Local override fallback activated)</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Metadata Creation Time</p>
                  <p className="text-xs font-mono text-surface-500 mt-1">{user.metadata.creationTime || 'Synchronous'}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 rounded-2xl">
                <AlertTriangle size={18} className="shrink-0" />
                <p className="text-xs font-medium font-sans">
                  Authentication stream offline in local sandbox container. Database sync bypassed.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Network offline and simulation testing */}
      <section className="space-y-6 hidden">
        <div className="flex items-center gap-3 text-surface-900 px-1">
          <CloudLightning size={20} className="text-primary" />
          <h3 className="text-xl font-bold tracking-tight">Offline Recovery Simulations & Diagnostics</h3>
        </div>

        <div className="card-professional p-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-surface-200">
            <div className="space-y-1 pr-6">
              <p className="text-lg font-bold text-surface-900 tracking-tight">Continuous Local Isolation Bypass</p>
              <p className="text-[11px] text-surface-500 font-medium">Bypasses external Firebase synchronizations. Real-time updates remain in browser caches only, testing fallback structures.</p>
            </div>

            <button
              onClick={() => enableLocalMode(!isLocalMode)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isLocalMode 
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/35 hover:bg-amber-500/25' 
                  : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/35 hover:bg-emerald-500/25'
              }`}
            >
              {isLocalMode ? <WifiOff size={14} /> : <Wifi size={14} />}
              <span>{isLocalMode ? 'Isolated Buffer (On)' : 'Remote Socket Sync (Off)'}</span>
            </button>
          </div>

          {/* SIMULATE QUOTA COMPLIANCE ERROR */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-surface-200">
            <div className="space-y-2 pr-6 max-w-xl">
              <p className="text-lg font-bold text-surface-900 tracking-tight flex items-center gap-2">
                <AlertTriangle size={18} className="text-danger" />
                <span>Simulate Firestore Quota Exceeded Exception</span>
              </p>
              <p className="text-[11px] text-surface-500 font-medium leading-relaxed">
                Check database compliance behaviors when the Firestore daily Free Tier quota runs dry. This simulates the browser alert warnings specifically requested in the developer manuals.
              </p>
              {quotaSimulated && (
                <div className="p-3 bg-red-600/10 text-red-600 border border-red-200/35 rounded-xl text-xs font-mono flex flex-col gap-1.5 animate-fade-in my-2">
                  <span className="font-extrabold uppercase font-mono">Diagnostic Path Override Triggered:</span>
                  <a 
                    href="https://console.firebase.google.com/project/react-example/firestore/databases/default/data?openUpgradeDialog=true"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold text-red-500 hover:text-red-700"
                  >
                    Console Upgrade Route Link
                  </a>
                </div>
              )}
            </div>

            <button
              onClick={handleSimulateQuotaExceeded}
              className="px-5 py-3 bg-danger text-white rounded-2xl font-extrabold text-xs transition-all hover:bg-red-700 active:scale-95 shrink-0 hover:shadow-lg"
            >
              Simulate Quota Limit Exception
            </button>
          </div>

          {/* SIMULATE DYNAMIC INSTANT TOAST ALERTS */}
          <div className="space-y-4">
            <p className="text-[10px] font-bold text-surface-500 uppercase tracking-widest font-mono">Simulate Real-time Socket Event Alerts</p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => triggerTestAlert('success')}
                className="px-4 py-2 bg-success/15 hover:bg-success/25 hover:scale-105 active:scale-95 border border-success/35 text-success rounded-xl text-xs font-bold transition-all"
              >
                💵 Success Toast
              </button>
              <button
                onClick={() => triggerTestAlert('info')}
                className="px-4 py-2 bg-primary/15 hover:bg-primary/25 hover:scale-105 active:scale-95 border border-primary/35 text-primary rounded-xl text-xs font-bold transition-all"
              >
                📣 Broadcast Information
              </button>
              <button
                onClick={() => triggerTestAlert('warning')}
                className="px-4 py-2 bg-warning/15 hover:bg-warning/25 hover:scale-105 active:scale-95 border border-warning/35 text-warning-dark dark:text-warning rounded-xl text-xs font-bold transition-all"
              >
                ⚠️ Recovery Warning Buffer
              </button>
              <button
                onClick={() => triggerTestAlert('error')}
                className="px-4 py-2 bg-danger/15 hover:bg-danger/25 hover:scale-105 active:scale-95 border border-danger/35 text-danger rounded-xl text-xs font-bold transition-all"
              >
                ⛔ Security Rules Collision
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Manual Helper helper functions */}
      <div className="pt-10 flex items-center justify-center gap-3 text-surface-300 hidden">
        <Shield size={16} />
        <span className="text-[10px] font-bold uppercase tracking-widest font-sans">SYSTEM DESTRUCTIVE BYPASS INTERACTION LAYER</span>
      </div>

      <ConfirmModal
        isOpen={isClearTransactionsModalOpen}
        title="Clear All Transactions"
        message="Are you absolutely certain you want to clear ALL transactions? This will preserve your budgets, members, loans, and goals settings."
        onConfirm={confirmClearTransactions}
        onCancel={() => setIsClearTransactionsModalOpen(false)}
      />

      <ConfirmModal
        isOpen={isHardResetModalOpen}
        title="Hard Reset Factory Database"
        message="CRITICAL ACTION: Wiping entire local database storage representation. This action cannot be undone and resets the application to a blank state. Proceed?"
        onConfirm={confirmHardResetState}
        onCancel={() => setIsHardResetModalOpen(false)}
      />

      <ConfirmModal
        isOpen={!!confirmAction}
        title={
          confirmAction?.action === 'delete' ? 'Delete User Account' :
          confirmAction?.action === 'disable' ? 'Disable User Account' :
          'Activate User Account'
        }
        message={(() => {
          const u = profiles.find(p => p.id === confirmAction?.userId);
          const name = u?.displayName || u?.email || 'this user';
          if (confirmAction?.action === 'delete') return `Are you sure you want to delete ${name}? This action cannot be undone and will permanently remove their profile.`;
          if (confirmAction?.action === 'disable') return `Are you sure you want to disable ${name}? They will temporarily lose access to their account.`;
          return `Are you sure you want to activate ${name}? They will regain full access to their account.`;
        })()}
        confirmText={
          confirmAction?.action === 'delete' ? 'Delete' :
          confirmAction?.action === 'disable' ? 'Disable' :
          'Activate'
        }
        cancelText="Cancel"
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmAction(null)}
        isDestructive={confirmAction?.action !== 'active'}
      />
    </div>
  );
}
