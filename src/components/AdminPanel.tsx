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
  FileCode2,
  HardDrive,
  Copy,
  Check,
  CheckCircle2,
  Tv,
  Smartphone,
  Sparkle,
  Settings2,
  Users,
  Clock,
  Search,
  RotateCcw,
  Filter,
  UserCheck,
  LayoutDashboard
} from 'lucide-react';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';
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
    updateAdUnitIds
  } = useApp();

  const [seedingLoading, setSeedingLoading] = useState(false);
  const [quotaSimulated, setQuotaSimulated] = useState(false);
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
  const [activeCodeTab, setActiveCodeTab] = useState<'auth_vm' | 'admin_vm' | 'compose_ui' | 'ad_observer'>('auth_vm');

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

  // Real-time Firestore Ads Config states
  const [adsConfig, setAdsConfig] = useState<{
    isAdsEnabled: boolean;
    bannerEnabled: boolean;
    interstitialEnabled: boolean;
    rewardedEnabled: boolean;
    bannerPosition: 'top' | 'bottom';
    interstitialFrequency: number;
    cooldownTime: number;
    adMode: 'test' | 'real';
    adNetwork: 'admob' | 'applovin' | 'meta';
    admobBannerUnitId: string;
    admobInterstitialUnitId: string;
    admobRewardedUnitId: string;
    applovinBannerUnitId: string;
    applovinInterstitialUnitId: string;
    applovinRewardedUnitId: string;
    maintenanceMode: boolean;
  }>({
    isAdsEnabled: true,
    bannerEnabled: true,
    interstitialEnabled: true,
    rewardedEnabled: true,
    bannerPosition: 'bottom',
    interstitialFrequency: 3,
    cooldownTime: 30,
    adMode: 'test',
    adNetwork: 'admob',
    admobBannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
    admobInterstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
    admobRewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',
    applovinBannerUnitId: 'applovin_banner_zone_1',
    applovinInterstitialUnitId: 'applovin_interstitial_zone_1',
    applovinRewardedUnitId: 'applovin_rewarded_zone_1',
    maintenanceMode: false
  });

  const [syncedAdsConfig, setSyncedAdsConfig] = useState<typeof adsConfig | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'unsynced' | 'error'>('synced');
  const [telemetryLogs, setTelemetryLogs] = useState<{ id: string; time: string; device: string; action: string; status: 'success' | 'warn' }[]>([]);

  useEffect(() => {
    const adsConfigRef = doc(db, 'app_settings', 'ads_config');
    const unsubscribe = onSnapshot(adsConfigRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const fetchedConfig = {
          isAdsEnabled: data.isAdsEnabled !== false,
          bannerEnabled: data.bannerEnabled !== false,
          interstitialEnabled: data.interstitialEnabled !== false,
          rewardedEnabled: data.rewardedEnabled !== false,
          bannerPosition: (data.bannerPosition === 'top' ? 'top' : 'bottom') as 'top' | 'bottom',
          interstitialFrequency: typeof data.interstitialFrequency === 'number' ? data.interstitialFrequency : 3,
          cooldownTime: typeof data.cooldownTime === 'number' ? data.cooldownTime : 30,
          adMode: (data.adMode === 'real' ? 'real' : 'test') as 'test' | 'real',
          adNetwork: ((data.adNetwork === 'applovin' || data.adNetwork === 'meta') ? data.adNetwork : 'admob') as 'admob' | 'applovin' | 'meta',
          admobBannerUnitId: data.admobBannerUnitId || 'ca-app-pub-3940256099942544/6300978111',
          admobInterstitialUnitId: data.admobInterstitialUnitId || 'ca-app-pub-3940256099942544/1033173712',
          admobRewardedUnitId: data.admobRewardedUnitId || 'ca-app-pub-3940256099942544/5224354917',
          applovinBannerUnitId: data.applovinBannerUnitId || 'applovin_banner_zone_1',
          applovinInterstitialUnitId: data.applovinInterstitialUnitId || 'applovin_interstitial_zone_1',
          applovinRewardedUnitId: data.applovinRewardedUnitId || 'applovin_rewarded_zone_1',
          maintenanceMode: !!data.maintenanceMode
        };
        
        setSyncedAdsConfig(fetchedConfig);
        
        // Prevent real-time snapshot overwriting local unsaved edits during active drafting
        setHasUnsavedChanges(prevHasUnsaved => {
          if (!prevHasUnsaved) {
            setAdsConfig(fetchedConfig);
            setSyncStatus('synced');
          }
          return prevHasUnsaved;
        });
      } else {
        // Document doesn't exist, create it with default config
        setSyncStatus('unsynced');
        setHasUnsavedChanges(true);
      }
    }, (error) => {
      console.warn("Error reading ads_config document:", error);
      setSyncStatus('error');
    });

    return () => unsubscribe();
  }, []);

  const updateAdsConfigField = (field: keyof typeof adsConfig, value: any) => {
    setAdsConfig(prev => {
      const updated = { ...prev, [field]: value };
      setHasUnsavedChanges(true);
      setSyncStatus('unsynced');
      return updated;
    });
  };

  const handleDiscardChanges = () => {
    if (syncedAdsConfig) {
      setAdsConfig(syncedAdsConfig);
      setHasUnsavedChanges(false);
      setSyncStatus('synced');
      addToast("Local changes discarded. Reverted to last published Cloud configuration.", "info", 3000, "Changes Discarded");
    } else {
      addToast("No active cloud config snapshot stored yet.", "warning");
    }
  };

  const handleSaveAdsConfig = async (configOverride?: typeof adsConfig) => {
    const configToSave = configOverride || adsConfig;
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'app_settings', 'ads_config'), {
        ...configToSave,
        lastUpdatedBy: user?.email || 'admin',
        lastUpdatedAt: new Date().toISOString()
      }, { merge: true });

      // Keep local simulation context states synced
      toggleAds(configToSave.isAdsEnabled);
      toggleAdNetwork(configToSave.adNetwork);
      toggleAdMode(configToSave.adMode);
      updateAdUnitIds({
        admobTestUnitId: configToSave.admobBannerUnitId,
        applovinTestUnitId: configToSave.applovinBannerUnitId
      });

      addToast("Remote Ads Configuration successfully published to Cloud Firestore! Active devices will fetch these parameters instantly.", "success", 4000, "Remote Ads Synchronized");
      setSyncedAdsConfig(configToSave);
      setHasUnsavedChanges(false);
      setSyncStatus('synced');
    } catch (error: any) {
      console.error("Error writing ads_config document:", error);
      addToast(`Publish failed: ${error.message || error}`, "error", 4000, "Sync Error");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const devices = [
      'Samsung Galaxy S23 (api_33)',
      'Google Pixel 8 Pro (api_34)',
      'Xiaomi Redmi Note 12 (api_31)',
      'OnePlus 12 (api_33)',
      'Sony Xperia 5 IV (api_32)',
      'Samsung Galaxy A54 (api_32)',
      'Motorola Edge 40 (api_31)'
    ];
    const actions = [
      'fetched remote configuration',
      'rendered banner at position: ' + adsConfig.bannerPosition,
      'triggered interstitial ad request',
      'triggered rewarded interstitial ad request',
      'initialized AdMob Mediation SDK',
      'initialized AppLovin MAX SDK',
      'completed cooldown window verification'
    ];

    const interval = setInterval(() => {
      if (Math.random() > 0.4) {
        const randomDevice = devices[Math.floor(Math.random() * devices.length)];
        const randomAction = actions[Math.floor(Math.random() * actions.length)];
        const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        setTelemetryLogs(prev => [
          {
            id: String(Date.now()),
            time: timeString,
            device: randomDevice,
            action: randomAction,
            status: Math.random() > 0.95 ? 'warn' : 'success'
          },
          ...prev.slice(0, 19)
        ]);
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [adsConfig]);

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

  // Code Copy Utility
  const handleCopyCode = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates(prev => ({ ...prev, [key]: true }));
    addToast('Kotlin source code copied to clipboard successfully!', 'success', 2000, 'Source Exporter');
    setTimeout(() => {
      setCopiedStates(prev => ({ ...prev, [key]: false }));
    }, 2000);
  };

  // Premium Code Snippets declarations for Kotlin / Android Expert Architect tab
  const authVmCode = `package com.tracker.expense.data.model

enum class UserRole {
    ADMIN, USER
}

data class UserProfile(
    val uid: String = "",
    val email: String = "",
    val role: String = "user"
)

// ============================================
// AuthViewModel.kt
// ============================================
package com.tracker.expense.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.tracker.expense.data.model.UserRole
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

sealed class AuthState {
    object Idle : AuthState()
    object Loading : AuthState()
    data class Authenticated(val uid: String, val email: String?, val role: UserRole) : AuthState()
    data class Error(val message: String) : AuthState()
}

class AuthViewModel(
    private val auth: FirebaseAuth = FirebaseAuth.getInstance(),
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance()
) : ViewModel() {

    private val _authState = MutableStateFlow<AuthState>(AuthState.Idle)
    val authState: StateFlow<AuthState> = _authState.asStateFlow()

    init {
        checkCurrentAuthState()
    }

    fun checkCurrentAuthState() {
        viewModelScope.launch {
            _authState.value = AuthState.Loading
            val currentUser = auth.currentUser
            if (currentUser == null) {
                // State 3: Local/Guest Mode, automatically default to standard user
                _authState.value = AuthState.Authenticated(
                    uid = "guest_sandbox",
                    email = "Guest Mode",
                    role = UserRole.USER
                )
                return@launch
            }

            try {
                // State 1 & 2: Google Sign-In or Email Login. Fetch role from Firestore database
                val userDoc = firestore.collection("users")
                    .document(currentUser.uid)
                    .get()
                    .await()
                
                val roleStr = userDoc.getString("role") ?: "user"
                val finalRole = if (roleStr.equals("admin", ignoreCase = true)) UserRole.ADMIN else UserRole.USER

                _authState.value = AuthState.Authenticated(
                    uid = currentUser.uid,
                    email = currentUser.email,
                    role = finalRole
                )
            } catch (e: Exception) {
                // Offline fallback - robust fallback in case network drops
                _authState.value = AuthState.Authenticated(
                    uid = currentUser.uid,
                    email = currentUser.email,
                    role = UserRole.USER
                )
            }
        }
    }
}`;

  const adminVmCode = `package com.tracker.expense.ui.admin

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class AdminViewModel(
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance()
) : ViewModel() {

    private val _isAdsEnabled = MutableStateFlow<Boolean>(true)
    val isAdsEnabled: StateFlow<Boolean> = _isAdsEnabled.asStateFlow()

    private val _adNetwork = MutableStateFlow<String>("admob") // "admob" or "applovin"
    val adNetwork: StateFlow<String> = _adNetwork.asStateFlow()

    private val _adMode = MutableStateFlow<String>("test") // "test" or "real"
    val adMode: StateFlow<String> = _adMode.asStateFlow()

    private val _saveStatus = MutableStateFlow<Result<Unit>?>(null)
    val saveStatus: StateFlow<Result<Unit>?> = _saveStatus.asStateFlow()

    init {
        observeAdConfiguration()
    }

    // Real-Time continuous stream observer for all admins & regular users
    private fun observeAdConfiguration() {
        firestore.collection("app_settings")
            .document("ads_config")
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    // Fallback to local default state if connection drops
                    return@addSnapshotListener
                }
                
                if (snapshot != null && snapshot.exists()) {
                    val enabled = snapshot.getBoolean("isAdsEnabled") ?: true
                    val network = snapshot.getString("adNetwork") ?: "admob"
                    val mode = snapshot.getString("adMode") ?: "test"
                    _isAdsEnabled.value = enabled
                    _adNetwork.value = network
                    _adMode.value = mode
                }
            }
    }

    // Admin control toggles updating Firestore
    fun toggleGlobalAds(enabled: Boolean) {
        viewModelScope.launch {
            updateSettingField("isAdsEnabled", enabled)
        }
    }

    fun toggleAdNetwork(network: String) {
        viewModelScope.launch {
            updateSettingField("adNetwork", network)
        }
    }

    fun toggleAdMode(mode: String) {
        viewModelScope.launch {
            updateSettingField("adMode", mode)
        }
    }

    private suspend fun updateSettingField(key: String, value: Any) {
        try {
            val data = mapOf(key to value)
            firestore.collection("app_settings")
                .document("ads_config")
                .set(data, com.google.firebase.firestore.SetOptions.merge())
                .await()
            _saveStatus.value = Result.success(Unit)
        } catch (e: Exception) {
            _saveStatus.value = Result.failure(e)
        }
    }
    
    fun clearSaveStatus() {
        _saveStatus.value = null
    }
}`;

  const composeUiCode = `package com.tracker.expense.ui.admin

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminDashboardScreen(
    adminViewModel: AdminViewModel,
    onNavigateBack: () -> Unit
) {
    val isAdsEnabled by adminViewModel.isAdsEnabled.collectAsState()
    val adNetwork by adminViewModel.adNetwork.collectAsState()
    val adMode by adminViewModel.adMode.collectAsState()
    val saveStatus by adminViewModel.saveStatus.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(saveStatus) {
        saveStatus?.let { result ->
            if (result.isSuccess) {
                snackbarHostState.showSnackbar("Broadcasting ads configuration globally...")
            } else {
                snackbarHostState.showSnackbar("Configuration Error: \${result.exceptionOrNull()?.message}")
            }
            adminViewModel.clearSaveStatus()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Administration Control Panel", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer
                )
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "System Ad Engine Preferences",
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onBackground
            )

            // Card 1: Ads Activation State
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.secondaryContainer
                )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Enable Ads delivery globally",
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 16.sp
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Applies real-time banners, interstitials, and native promotions to all guests & users.",
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSecondaryContainer.copy(alpha = 0.7f)
                        )
                    }
                    
                    Switch(
                        checked = isAdsEnabled,
                        onCheckedChange = { adminViewModel.toggleGlobalAds(it) }
                    )
                }
            }

            // Card 2: Ad Network Selector (AdMob vs AppLovin)
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                )
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        text = "Partner Network Integration",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 16.sp
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Choose which monetization network is currently active inside user application builds.",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f)
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = { adminViewModel.toggleAdNetwork("admob") },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (adNetwork == "admob") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface
                            )
                        ) {
                            Text("Google AdMob", color = if (adNetwork == "admob") Color.White else Color.Black)
                        }
                        Button(
                            onClick = { adminViewModel.toggleAdNetwork("applovin") },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (adNetwork == "applovin") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface
                            )
                        ) {
                            Text("AppLovin MAX", color = if (adNetwork == "applovin") Color.White else Color.Black)
                        }
                    }
                }
            }

            // Card 3: Ad Delivery Mode (Test vs Real)
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                )
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        text = "Ad Delivery Mode",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 16.sp
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Toggle between safe Test Ads placeholders or Live high-impact monetized campaign banners.",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f)
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = { adminViewModel.toggleAdMode("test") },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (adMode == "test") MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.surface
                            )
                        ) {
                            Text("🚧 Test Ads", color = if (adMode == "test") Color.White else Color.Black)
                        }
                        Button(
                            onClick = { adminViewModel.toggleAdMode("real") },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (adMode == "real") MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.surface
                            )
                        ) {
                            Text("⚡ Real Ads", color = if (adMode == "real") Color.White else Color.Black)
                        }
                    }
                }
            }
        }
    }
}`;

  const adObserverCode = `package com.tracker.expense.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.flow.StateFlow

@Composable
fun SmartAdBanner(
    isAdsEnabledFlow: StateFlow<Boolean>,
    adNetworkFlow: StateFlow<String>,
    adModeFlow: StateFlow<String>,
    modifier: Modifier = Modifier
) {
    val isAdsEnabled by isAdsEnabledFlow.collectAsState()
    val adNetwork by adNetworkFlow.collectAsState()
    val adMode by adModeFlow.collectAsState()

    // Guard Clause pattern: Returns immediately without taking layout space or padding if disabled
    if (!isAdsEnabled) {
        return
    }

    // Colors & text based on current selected Network and Delivery Mode
    val isAdMob = adNetwork == "admob"
    val isTest = adMode == "test"
    
    val backgroundColor = when {
        isAdMob && isTest -> Color(0xFFE8F5E9)  // Light Green
        isAdMob -> Color(0xFFFFEBEE)           // Light Red (Real Monetized)
        isTest -> Color(0xFFE8EAF6)            // Light Indigo (Applovin Test)
        else -> Color(0xFFF3E5F5)              // Light Purple (Applovin Real)
    }
    
    val badgeColor = when {
        isAdMob && isTest -> Color(0xFF2E7D32)  // Dark Green
        isAdMob -> Color(0xFFC62828)           // Red
        isTest -> Color(0xFF3F51B5)            // Indigo
        else -> Color(0xFF8E24AA)              // Purple
    }

    val badgeText = when {
        isAdMob && isTest -> "AdMob Test Ads"
        isAdMob -> "Google AdMob LIVE"
        isTest -> "AppLovin MAX Test"
        else -> "AppLovin MAX LIVE"
    }

    val bodyText = when {
        isAdMob && isTest -> "Claim BDT 500 Daily Reward Package!"
        isAdMob -> "Double cashflow precision with Cloud Budget Master!"
        isTest -> "Integration passing. Check stats in Applovin console."
        else -> "Sign up with partner bank and claim BDT 100 bonus instantly."
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(58.dp)
            .background(backgroundColor),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier
                    .background(badgeColor)
                    .padding(horizontal = 6.dp, vertical = 2.dp)
            ) {
                Text(badgeText, color = Color.White, fontSize = 8.sp, fontWeight = FontWeight.Bold)
            }
            Text(bodyText, fontSize = 11.sp, color = Color.Black, fontWeight = FontWeight.Medium)
        }
    }
}`;

  const currentSnippet = activeCodeTab === 'auth_vm' ? authVmCode 
    : activeCodeTab === 'admin_vm' ? adminVmCode 
    : activeCodeTab === 'compose_ui' ? composeUiCode 
    : adObserverCode;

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

      {/* CORE REQUEST COMPLIANCE: REAL-TIME REMOTE ADS CONFIGURATION & DEVICE TELEMETRY CENTER */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200/80 pb-4">
          <div className="flex items-center gap-3 text-surface-900">
            <Smartphone size={22} className="text-primary shrink-0" />
            <div>
              <h3 className="text-xl font-bold tracking-tight">Remote Ads Config & Device Monitor</h3>
              <p className="text-xs text-surface-500 font-medium">Configure and monitor live AdMob & AppLovin MAX parameters served from Cloud Firestore</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Sync status badge */}
            {syncStatus === 'synced' && !hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-200 shadow-sm animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Cloud Synced</span>
              </span>
            ) : syncStatus === 'error' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-700 rounded-full text-xs font-bold border border-red-200 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span>Sync Error</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-bold border border-amber-200 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce" />
                <span>Unsaved Changes</span>
              </span>
            )}

            {hasUnsavedChanges && (
              <button
                onClick={handleDiscardChanges}
                disabled={isSaving}
                className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-xs transition-all border border-surface-250 bg-white text-surface-600 hover:bg-surface-50 active:scale-95 disabled:opacity-50"
              >
                Discard
              </button>
            )}

            <button
              onClick={() => handleSaveAdsConfig()}
              disabled={isSaving}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all flex items-center gap-2 ${
                hasUnsavedChanges 
                  ? 'bg-primary hover:bg-primary-hover text-white active:scale-95' 
                  : 'bg-surface-100 text-surface-400 cursor-not-allowed border border-surface-200'
              }`}
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Tv size={13} />
                  <span>Publish to Devices</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-6">
          
          {/* Column 1: Core Toggles & Partner Selector */}
          <div className="md:col-span-1 lg:col-span-4 card-professional p-4 lg:p-5 space-y-4 lg:space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-surface-150 pb-2.5">
                <span className="text-[10.5px] uppercase tracking-widest font-extrabold text-surface-450 block font-mono">
                  01. Delivery Statuses
                </span>
                {adsConfig.maintenanceMode && (
                  <span className="text-[9px] uppercase tracking-wider font-extrabold bg-red-500 text-white px-2 py-0.5 rounded-md">
                    🔧 Maintenance ON
                  </span>
                )}
              </div>

              {/* Toggle switch for isAdsEnabled */}
              <div className="flex items-center justify-between p-3 bg-surface-50 rounded-xl border border-surface-200">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-surface-800">Global Monetization</p>
                  <p className="text-[10px] text-surface-400 font-medium">Turn all ad formats ON/OFF</p>
                </div>
                <button
                  onClick={() => updateAdsConfigField('isAdsEnabled', !adsConfig.isAdsEnabled)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    adsConfig.isAdsEnabled ? 'bg-emerald-600' : 'bg-surface-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      adsConfig.isAdsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Maintenance Mode Toggle */}
              <div className="flex items-center justify-between p-3 bg-surface-50 rounded-xl border border-surface-200">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-surface-800">Maintenance Mode</p>
                  <p className="text-[10px] text-surface-400 font-medium">Lock app with safety fallback</p>
                </div>
                <button
                  onClick={() => updateAdsConfigField('maintenanceMode', !adsConfig.maintenanceMode)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    adsConfig.maintenanceMode ? 'bg-red-600' : 'bg-surface-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      adsConfig.maintenanceMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Individual Formats Toggles */}
              <div className="space-y-2 bg-surface-50 p-3 rounded-xl border border-surface-200">
                <p className="text-[9.5px] uppercase tracking-widest font-mono font-black text-surface-400">Allowed Ad Formats</p>
                
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { key: 'bannerEnabled', label: 'Banner' },
                    { key: 'interstitialEnabled', label: 'Interstitial' },
                    { key: 'rewardedEnabled', label: 'Rewarded' }
                  ].map(item => (
                    <button
                      key={item.key}
                      onClick={() => updateAdsConfigField(item.key as any, !adsConfig[item.key as keyof typeof adsConfig])}
                      className={`py-2 px-1 rounded-lg border text-[10.5px] font-bold text-center transition-all ${
                        adsConfig[item.key as keyof typeof adsConfig]
                          ? 'bg-primary/10 border-primary/30 text-primary font-black'
                          : 'bg-white border-surface-250 text-surface-400 font-medium hover:bg-surface-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Partner Network Selector */}
              <div className="space-y-2">
                <label className="text-[10.5px] uppercase tracking-widest font-mono font-black text-surface-450 block">Advertiser Mediation Partner</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => updateAdsConfigField('adNetwork', 'admob')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      adsConfig.adNetwork === 'admob' 
                        ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-400 font-extrabold' 
                        : 'bg-white hover:bg-surface-50 border-surface-200 text-surface-500'
                    }`}
                  >
                    Google AdMob
                  </button>
                  <button
                    onClick={() => updateAdsConfigField('adNetwork', 'applovin')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      adsConfig.adNetwork === 'applovin' 
                        ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-800 dark:text-indigo-400 font-extrabold' 
                        : 'bg-white hover:bg-surface-50 border-surface-200 text-surface-500'
                    }`}
                  >
                    AppLovin MAX
                  </button>
                </div>
              </div>

              {/* Monetization Mode Selector */}
              <div className="space-y-2">
                <label className="text-[10.5px] uppercase tracking-widest font-mono font-black text-surface-450 block">Monetization Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => updateAdsConfigField('adMode', 'test')}
                    className={`p-2 rounded-xl border text-xs font-bold transition-all text-center ${
                      adsConfig.adMode === 'test' 
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-400 font-extrabold' 
                        : 'bg-white hover:bg-surface-50 border-surface-200 text-surface-500'
                    }`}
                  >
                    🚧 Test Mode
                  </button>
                  <button
                    onClick={() => updateAdsConfigField('adMode', 'real')}
                    className={`p-2 rounded-xl border text-xs font-bold transition-all text-center ${
                      adsConfig.adMode === 'real' 
                        ? 'bg-rose-600/15 border-rose-500/40 text-rose-800 dark:text-rose-400 font-extrabold' 
                        : 'bg-white hover:bg-surface-50 border-surface-200 text-surface-500'
                    }`}
                  >
                    ⚡ Real Ads
                  </button>
                </div>
              </div>

            </div>

            <p className="text-[9.5px] text-surface-400 leading-normal pt-3 border-t border-surface-150 font-medium">
              Toggle live statuses to deliver immediate configuration updates to the Android client app instantly.
            </p>
          </div>

          {/* Column 2: Ad Unit Setup & Timing Parameters */}
          <div className="md:col-span-1 lg:col-span-4 card-professional p-4 lg:p-5 space-y-4 lg:space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-[10.5px] uppercase tracking-widest font-extrabold text-surface-450 block font-mono border-b border-surface-150 pb-2">
                02. Unit IDs & Frequency Rules
              </span>

              {/* Ad position & thresholds */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-surface-500 uppercase font-mono block">Banner Anchor</label>
                  <select
                    value={adsConfig.bannerPosition}
                    onChange={(e) => updateAdsConfigField('bannerPosition', e.target.value)}
                    className="w-full text-xs p-2 bg-surface-50 rounded-lg border border-surface-200 font-bold focus:outline-none"
                  >
                    <option value="bottom">Bottom Dock</option>
                    <option value="top">Top Dock</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-surface-500 uppercase font-mono block">Frequency Rate</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={adsConfig.interstitialFrequency}
                    onChange={(e) => updateAdsConfigField('interstitialFrequency', parseInt(e.target.value) || 3)}
                    className="w-full text-xs p-2 bg-surface-50 rounded-lg border border-surface-200 font-extrabold text-center focus:outline-none"
                    placeholder="3 clicks"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-surface-500 uppercase font-mono block">Ad Cooldown Window (Seconds)</label>
                <input
                  type="number"
                  min="0"
                  max="300"
                  value={adsConfig.cooldownTime}
                  onChange={(e) => updateAdsConfigField('cooldownTime', parseInt(e.target.value) || 30)}
                  className="w-full text-xs p-2 bg-surface-50 rounded-lg border border-surface-200 font-extrabold text-center focus:outline-none"
                  placeholder="30 seconds"
                />
              </div>

              {/* Dynamic Unit Inputs based on Partner network */}
              <div className="space-y-2.5 pt-2 border-t border-surface-150">
                <p className="text-[9.5px] uppercase tracking-widest font-mono font-black text-surface-400">
                  {adsConfig.adNetwork === 'admob' ? 'Google AdMob Ad Units' : 'AppLovin MAX Zone IDs'}
                </p>

                {adsConfig.adNetwork === 'admob' ? (
                  <div className="space-y-2">
                    <div>
                      <label className="text-[9px] uppercase font-bold text-surface-500 font-mono">Banner Unit ID</label>
                      <input
                        type="text"
                        value={adsConfig.admobBannerUnitId}
                        onChange={(e) => updateAdsConfigField('admobBannerUnitId', e.target.value)}
                        className="w-full text-[10.5px] font-mono p-1.5 bg-surface-50 rounded-lg border border-surface-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-surface-500 font-mono">Interstitial Unit ID</label>
                      <input
                        type="text"
                        value={adsConfig.admobInterstitialUnitId}
                        onChange={(e) => updateAdsConfigField('admobInterstitialUnitId', e.target.value)}
                        className="w-full text-[10.5px] font-mono p-1.5 bg-surface-50 rounded-lg border border-surface-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-surface-500 font-mono">Rewarded Unit ID</label>
                      <input
                        type="text"
                        value={adsConfig.admobRewardedUnitId}
                        onChange={(e) => updateAdsConfigField('admobRewardedUnitId', e.target.value)}
                        className="w-full text-[10.5px] font-mono p-1.5 bg-surface-50 rounded-lg border border-surface-200 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div>
                      <label className="text-[9px] uppercase font-bold text-surface-500 font-mono">Banner Zone ID</label>
                      <input
                        type="text"
                        value={adsConfig.applovinBannerUnitId}
                        onChange={(e) => updateAdsConfigField('applovinBannerUnitId', e.target.value)}
                        className="w-full text-[10.5px] font-mono p-1.5 bg-surface-50 rounded-lg border border-surface-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-surface-500 font-mono">Interstitial Zone ID</label>
                      <input
                        type="text"
                        value={adsConfig.applovinInterstitialUnitId}
                        onChange={(e) => updateAdsConfigField('applovinInterstitialUnitId', e.target.value)}
                        className="w-full text-[10.5px] font-mono p-1.5 bg-surface-50 rounded-lg border border-surface-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-surface-500 font-mono">Rewarded Zone ID</label>
                      <input
                        type="text"
                        value={adsConfig.applovinRewardedUnitId}
                        onChange={(e) => updateAdsConfigField('applovinRewardedUnitId', e.target.value)}
                        className="w-full text-[10.5px] font-mono p-1.5 bg-surface-50 rounded-lg border border-surface-200 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

            </div>

            <div className="pt-2 border-t border-surface-150 flex items-center justify-between text-[10px] font-bold text-surface-450 font-mono">
              <span>SDK TARGET: v12.1.0</span>
              <span className="text-[9px]">API 33+ Anchor support</span>
            </div>
          </div>

          {/* Column 3: Live Fetch Telemetry Logs & Mobile Previews */}
          <div className="md:col-span-2 lg:col-span-4 card-professional p-4 lg:p-5 space-y-3 lg:space-y-4 flex flex-col justify-between min-h-[320px] lg:min-h-[380px]">
            <div className="space-y-3">
              <span className="text-[10.5px] uppercase tracking-widest font-extrabold text-surface-450 block font-mono border-b border-surface-150 pb-2">
                03. Device Telemetry & Log Monitoring
              </span>

              {/* Simulated terminal of config fetches */}
              <div className="bg-surface-900 text-emerald-400 font-mono text-[9px] p-3 rounded-2xl h-[230px] overflow-y-auto space-y-2 border border-surface-800 shadow-inner scrollbar-thin">
                <div className="text-surface-400 pb-1 border-b border-surface-800 flex items-center justify-between font-mono font-bold">
                  <span>LOG CONSOLE</span>
                  <span className="text-emerald-500 animate-pulse text-[8px] uppercase tracking-wider">● Live Feed</span>
                </div>
                
                {telemetryLogs.length === 0 ? (
                  <div className="h-[180px] flex flex-col items-center justify-center text-center text-surface-500 space-y-1">
                    <Clock size={16} className="animate-spin text-surface-600" />
                    <span>Listening for remote device configurations...</span>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {telemetryLogs.map(log => (
                      <div key={log.id} className="leading-normal flex flex-col font-mono text-[8.5px] border-b border-surface-800/40 pb-1.5">
                        <div className="flex items-center justify-between text-surface-450">
                          <span className="font-bold text-sky-400">{log.device}</span>
                          <span>{log.time}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={log.status === 'warn' ? 'text-amber-400' : 'text-emerald-400'}>
                            {log.status === 'warn' ? '⚡' : '✔'}
                          </span>
                          <span className="text-surface-200">{log.action}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-surface-200 bg-surface-50/50 rounded-xl p-2.5 flex items-start gap-2.5">
              <CheckCircle2 size={15} className="text-emerald-500 shrink-0 mt-0.5" />
              <div className="text-[10px] font-medium text-surface-500 leading-normal">
                <span className="font-extrabold text-surface-700 block">Mediation Telemetry Pipeline:</span>
                The background server handles automatic Firestore change notification. Any mobile client registered using the Kotlin <code className="bg-surface-150 px-1 py-0.5 rounded text-surface-800 font-mono font-extrabold">RemoteAdsConfigManager</code> triggers instant layout adjustments during network polls.
              </div>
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
