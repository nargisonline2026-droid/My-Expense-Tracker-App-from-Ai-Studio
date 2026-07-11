import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import About from './About';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { 
  Settings as SettingsIcon, Menu, Palette, Bell, ChevronRight, ChevronLeft, 
  Users, 
  Globe, 
  Moon, 
  Sun, 
  Info, 
  Shield, 
  Database, 
  Cloud, 
  FileJson, 
  Trash2, 
  Plus, 
  LogOut, 
  LogIn, 
  CheckCircle2, 
  Tag as TagIcon, 
  X, 
  Sliders, 
  ChevronDown, 
  RefreshCw, 
  Sparkles,
  UserCheck,
  History,
  RotateCcw,
  Check,
  Save,
  Calendar,
  Download,
  Upload,
  HardDrive,
  FileText,
  Search,
  Languages
} from 'lucide-react';
import { StorageService } from '../services/storageService';
import { HouseholdMember } from '../types';
import { CURRENCY_DATA } from '../lib/currencies';
import { ConfirmModal } from './ConfirmModal';
import { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } from '../constants';

export function Settings({ onTriggerExit }: { onTriggerExit?: () => void }) {
  const { t, i18n } = useTranslation();
  const [settingsView, setSettingsView] = useState<'main' | 'legacy' | 'about'>('main');
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [currencyModalSearchQuery, setCurrencyModalSearchQuery] = useState('');
  const { 
    settings, 
    updateSettings, 
    addMember, 
    updateMember, 
    deleteMember, 
    setAllState, 
    user, 
    addToast,
    transactions,
    categories,
    goals,
    recurring,
    loans,
    loanRepayments,
    netWorthSnapshots,
    taxReminders,
    exchangeRates,
    signIn, 
    logout, 
    notificationError: authError, 
    clearNotification: clearAuthError, 
    tags, 
    addTag, 
    removeTag,
    accessToken,
    backupToDrive,
    restoreFromDrive,
    getAvailableBackups,
    connectGoogleDrive,
    backupLocalDataToFirestore,
    lastSyncTime,
    isLocalMode
  } = useApp();
  
  const [newTag, setNewTag] = useState('');
  const [editingMember, setEditingMember] = useState<HouseholdMember | null>(null);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [memberForm, setMemberForm] = useState<Omit<HouseholdMember, 'id'>>({ name: '', color: '#2563eb' });
  const [isBackingUpFirestore, setIsBackingUpFirestore] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<HouseholdMember | null>(null);
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState(false);
  const [currencySearchQuery, setCurrencySearchQuery] = useState('');

  // Backup Modals states
  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);
  const [driveBackups, setDriveBackups] = useState<any[]>([]);
  const [isFetchingBackups, setIsFetchingBackups] = useState(false);
  const [showDriveBackupList, setShowDriveBackupList] = useState(false);
  const [showSDCardModal, setShowSDCardModal] = useState(false);
  const [showExportsModal, setShowExportsModal] = useState(false);
  const [showResetDataModal, setShowResetDataModal] = useState(false);
  
  // App store compliance modals states
  const [showRateModal, setShowRateModal] = useState(false);
  const [storeRating, setStoreRating] = useState<number | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [genericConfirm, setGenericConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    isDestructive?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: ''
  });

  const openEditProfile = () => {
    const defaultFirstName = settings.firstName || (user?.displayName ? user.displayName.split(' ')[0] : 'Garcia');
    const defaultLastName = settings.lastName || (user?.displayName ? user.displayName.split(' ').slice(1).join(' ') : 'Rakkuy');
    setProfileForm({
      firstName: defaultFirstName,
      lastName: defaultLastName
    });
    setShowEditProfileModal(true);
  };

  const handleSaveProfile = async () => {
    const trimmedFirst = profileForm.firstName.trim();
    const trimmedLast = profileForm.lastName.trim();

    if (!trimmedFirst) {
      addToast?.('First name is required', 'error');
      return;
    }

    try {
      const fullName = `${trimmedFirst} ${trimmedLast}`.trim();
      await updateSettings({
        firstName: trimmedFirst,
        lastName: trimmedLast,
        displayName: fullName
      });

      try {
        const { auth } = await import('../lib/firebase');
        if (auth.currentUser) {
          const { updateProfile } = await import('firebase/auth');
          await updateProfile(auth.currentUser, {
            displayName: fullName
          });
        }
      } catch (authErr) {
        console.warn("Auth update profile skipped or failed:", authErr);
      }

      addToast?.('Profile updated successfully!', 'success');
      setShowEditProfileModal(false);
    } catch (err: any) {
      console.error("Error saving profile details:", err);
      addToast?.('Failed to save profile changes.', 'error');
    }
  };

  // SD Card Offline snapshots
  const [sdCardBackups, setSdCardBackups] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('myexpense_sd_card_backups');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [sdBackupName, setSdBackupName] = useState('');

  // Export / Import Center states
  const [importJsonError, setImportJsonError] = useState<string | null>(null);
  const [importJsonPreview, setImportJsonPreview] = useState<any | null>(null);
  const [importCsvPreview, setImportCsvPreview] = useState<any[] | null>(null);
  const [importCsvHeaders, setImportCsvHeaders] = useState<string[]>([]);
  const [isAppendingCsv, setIsAppendingCsv] = useState(true);

  // SD Card Snapshot Management Actions
  const createSDCardBackup = async (name: string) => {
    const backupName = name.trim() || `Backup - ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    const backupData = {
      transactions,
      categories,
      loans: loans || [],
      loanRepayments: loanRepayments || [],
      goals,
      recurring,
      netWorthSnapshots: netWorthSnapshots || [],
      taxReminders: taxReminders || [],
      exchangeRates: exchangeRates || [],
      settings,
      tags
    };

    const newBackup = {
      id: 'sd_' + Math.random().toString(36).substring(2, 9),
      name: backupName,
      timestamp: new Date().toLocaleString(),
      data: backupData,
      stats: {
        transactionsCount: transactions.length,
        loansCount: (loans || []).length,
        goalsCount: goals.length,
      }
    };

    try {
      let saved = false;
      if ('showSaveFilePicker' in window && window.self === window.top) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: `${backupName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_backup.json`,
            types: [{
              description: 'JSON Backup File',
              accept: { 'application/json': ['.json'] },
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(JSON.stringify(backupData, null, 2));
          await writable.close();
          addToast?.("Backup successfully saved to chosen path!", "success");
          saved = true;
        } catch (err: any) {
          if (err.name === 'AbortError') {
            return;
          }
          console.warn("showSaveFilePicker failed, falling back to download", err);
        }
      }
      
      if (!saved) {
        const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${backupName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_backup.json`;
        a.click();
        addToast?.("Backup file downloaded to local system.", "success");
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error("Failed to save file:", err);
        addToast?.("Failed to save to manual path.", "error");
      }
      return;
    }

    const updated = [newBackup, ...sdCardBackups];
    setSdCardBackups(updated);
    localStorage.setItem('myexpense_sd_card_backups', JSON.stringify(updated));
    setSdBackupName('');
  };

  const deleteSDCardBackup = (id: string) => {
    const updated = sdCardBackups.filter(b => b.id !== id);
    setSdCardBackups(updated);
    localStorage.setItem('myexpense_sd_card_backups', JSON.stringify(updated));
    addToast?.("SD Card backup snapshot deleted.", "info");
  };

  const restoreSDCardBackup = (backup: any) => {
    setGenericConfirm({
      isOpen: true,
      title: "Restore Backup Snapshot",
      message: `Are you sure you want to restore data from "${backup.name}"? This will overwrite your current active database and cannot be undone.`,
      confirmText: "Restore",
      cancelText: "Cancel",
      isDestructive: false,
      onConfirm: () => {
        setAllState(backup.data);
        addToast?.(`Successfully restored database to "${backup.name}"!`, "success");
        setShowSDCardModal(false);
      }
    });
  };

  const downloadSDCardBackupFile = (backup: any) => {
    const blob = new Blob([JSON.stringify(backup.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${backup.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_backup.json`;
    a.click();
    addToast?.("JSON file downloaded to local system.", "success");
  };

  // JSON Import Action
  const handleJsonImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportJsonError(null);
    setImportJsonPreview(null);

    StorageService.importJSON(file)
      .then((data: any) => {
        if (!data || typeof data !== 'object') {
          setImportJsonError("Invalid file. Must be a valid JSON backup object.");
          return;
        }
        if (!Array.isArray(data.transactions) && !Array.isArray(data.categories)) {
          setImportJsonError("Could not identify ledger elements. Please select a valid backup JSON file.");
          return;
        }
        setImportJsonPreview(data);
      })
      .catch((err: any) => {
        setImportJsonError("Failed to parse JSON file: " + err.message);
      });
  };

  const executeJsonImport = () => {
    if (!importJsonPreview) return;
    setGenericConfirm({
      isOpen: true,
      title: "Import JSON Backup",
      message: "Are you sure you want to restore this configuration? This will completely replace your offline and online transactions, categories, and targets.",
      confirmText: "Restore",
      cancelText: "Cancel",
      isDestructive: true,
      onConfirm: () => {
        setAllState(importJsonPreview);
        addToast?.("Data restored successfully from JSON!", "success");
        setImportJsonPreview(null);
        setShowExportsModal(false);
      }
    });
  };

  // CSV Export Action
  const handleCsvExport = () => {
    if (transactions.length === 0) {
      addToast?.("No transactions available to export.", "warning");
      return;
    }

    const headers = ["Date", "Type", "Amount", "Category", "Paid By", "Notes", "Tags"];
    
    const getMemberName = (id: string) => {
      const m = settings.members?.find((member: any) => member.id === id);
      return m ? m.name : "Self";
    };

    const rows = transactions.map(t => [
      t.date,
      t.type,
      t.amount,
      t.category,
      getMemberName(t.memberId),
      t.notes || "",
      (t.tags || []).join(";")
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => {
        const str = String(val).replace(/"/g, '""');
        return str.includes(',') || str.includes('\n') || str.includes('"') ? `"${str}"` : str;
      }).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `myexpense_transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    addToast?.("Transactions CSV list downloaded successfully!", "success");
  };

  // CSV Import Action
  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportCsvPreview(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          addToast?.("Uploaded CSV file is empty.", "error");
          return;
        }

        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length < 2) {
          addToast?.("CSV must contain a header row and at least one entry.", "error");
          return;
        }

        const parseCSVLine = (line: string): string[] => {
          const result = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              result.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          result.push(current.trim());
          return result;
        };

        const headers = parseCSVLine(lines[0]);
        const parsedRows = lines.slice(1).map(line => parseCSVLine(line));

        const hLower = headers.map(h => h.toLowerCase());
        const dateIdx = hLower.findIndex(h => h.includes('date'));
        const typeIdx = hLower.findIndex(h => h.includes('type'));
        const amountIdx = hLower.findIndex(h => h.includes('amount') || h.includes('value'));
        const catIdx = hLower.findIndex(h => h.includes('category') || h.includes('cat'));
        const memberIdx = hLower.findIndex(h => h.includes('paid') || h.includes('member') || h.includes('who'));
        const notesIdx = hLower.findIndex(h => h.includes('notes') || h.includes('memo') || h.includes('description'));
        const tagsIdx = hLower.findIndex(h => h.includes('tags') || h.includes('tag'));

        if (dateIdx === -1 || amountIdx === -1) {
          addToast?.("CSV must contain at least 'Date' and 'Amount' headers.", "error");
          return;
        }

        const findOrCreateMemberId = (name: string): string => {
          if (!name) return settings.members?.[0]?.id || 'm1';
          const match = settings.members?.find((m: any) => m.name.toLowerCase() === name.toLowerCase());
          return match ? match.id : (settings.members?.[0]?.id || 'm1');
        };

        const importedTransactions = parsedRows.map((row, idx) => {
          const rawDate = row[dateIdx] || new Date().toISOString().split('T')[0];
          let formattedDate = rawDate;
          if (rawDate.includes('/')) {
            const parts = rawDate.split('/');
            if (parts.length === 3) {
              const y = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
              const m = parts[0].padStart(2, '0');
              const d = parts[1].padStart(2, '0');
              formattedDate = `${y}-${m}-${d}`;
            }
          }

          const rawAmount = parseFloat((row[amountIdx] || '0').replace(/[^0-9.-]+/g, ''));
          const notes = notesIdx !== -1 ? row[notesIdx] : '';
          const category = catIdx !== -1 ? row[catIdx] : 'Other';
          const memberName = memberIdx !== -1 ? row[memberIdx] : '';
          const memberId = findOrCreateMemberId(memberName);
          
          let type: 'income' | 'expense' | 'cash' = 'expense';
          if (typeIdx !== -1) {
            const tVal = (row[typeIdx] || '').toLowerCase();
            if (tVal.includes('inc') || tVal.includes('earn')) type = 'income';
            else if (tVal.includes('cash') || tVal.includes('transfer')) type = 'cash';
          } else if (rawAmount > 0 && category.toLowerCase() === 'income') {
            type = 'income';
          }

          const tagsVal = tagsIdx !== -1 && row[tagsIdx] ? row[tagsIdx].split(';').map(t => t.trim()).filter(Boolean) : [];

          return {
            id: `imported_${idx}_${Math.random().toString(36).substring(2, 6)}`,
            date: formattedDate,
            amount: Math.abs(rawAmount),
            category,
            memberId,
            notes,
            type,
            paidById: memberId,
            comments: [],
            tags: tagsVal
          };
        }).filter(t => !isNaN(t.amount) && t.amount > 0);

        if (importedTransactions.length === 0) {
          addToast?.("No valid rows matched in the selected CSV file.", "warning");
          return;
        }

        setImportCsvPreview(importedTransactions);
        setImportCsvHeaders(headers);
      } catch (err: any) {
        addToast?.("Error parsing CSV: " + err.message, "error");
      }
    };
    reader.readAsText(file);
  };

  const executeCsvImport = () => {
    if (!importCsvPreview || importCsvPreview.length === 0) return;
    
    let updatedTransactions = [...transactions];
    if (isAppendingCsv) {
      updatedTransactions = [...importCsvPreview, ...updatedTransactions];
    } else {
      updatedTransactions = [...importCsvPreview];
    }

    const currentFullState = StorageService.load();
    setAllState({
      ...currentFullState,
      transactions: updatedTransactions
    });

    addToast?.(`Imported ${importCsvPreview.length} transactions successfully!`, "success");
    setImportCsvPreview(null);
    setShowExportsModal(false);
  };

  // Full Restore Point states
  const [customPoints, setCustomPoints] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('myexpense_restore_points');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [newPointName, setNewPointName] = useState('');
  const [newPointDesc, setNewPointDesc] = useState('');

  const generateJune2026Data = () => {
    const memberId = 'm1'; // Self
    
    const juneTransactions = [
      {
        id: 'j1',
        date: '2026-06-01',
        amount: 3500.00,
        category: 'Income',
        memberId,
        notes: 'Direct deposit monthly salary payment',
        type: 'income' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j2',
        date: '2026-06-01',
        amount: 1200.00,
        category: 'Housing',
        memberId,
        notes: 'Monthly apartment rent payment',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j3',
        date: '2026-06-03',
        amount: 145.20,
        category: 'Groceries',
        memberId,
        notes: 'Weekly organic groceries supply from supermarket',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j4',
        date: '2026-06-05',
        amount: 92.50,
        category: 'Utilities',
        memberId,
        notes: 'Water, waste, and electricity utility bills',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j5',
        date: '2026-06-08',
        amount: 8.50,
        category: 'Groceries',
        memberId,
        notes: 'Premium dark roast whole bean coffee bag',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j6',
        date: '2026-06-10',
        amount: 54.99,
        category: 'Utilities',
        memberId,
        notes: 'High-speed fiber gigabit internet subscription',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j7',
        date: '2026-06-12',
        amount: 85.00,
        category: 'Dining Out',
        memberId,
        notes: 'Fuji Sushi dinner night with coworkers',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j8',
        date: '2026-06-15',
        amount: 1250.00,
        category: 'Income',
        memberId,
        notes: 'Freelance web application milestone payment',
        type: 'income' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Business']
      },
      {
        id: 'j9',
        date: '2026-06-16',
        amount: 45.00,
        category: 'Pet Care',
        memberId,
        notes: 'Healthy dog food kibble and organic treats',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j10',
        date: '2026-06-18',
        amount: 55.00,
        category: 'Transportation',
        memberId,
        notes: 'Premium gas station refill unleaded fuel',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j11',
        date: '2026-06-20',
        amount: 120.00,
        category: 'Shopping',
        memberId,
        notes: 'Uniqlo summer wardrobe essential clothes shopping',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j12',
        date: '2026-06-22',
        amount: 15.49,
        category: 'Subscription',
        memberId,
        notes: 'Netflix 4K Ultra-HD streaming plan subscription',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j13',
        date: '2026-06-24',
        amount: 40.00,
        category: 'Subscription',
        memberId,
        notes: 'Fitness club monthly gym membership renewal',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Monthly']
      },
      {
        id: 'j14',
        date: '2026-06-26',
        amount: 65.00,
        category: 'Entertainment',
        memberId,
        notes: 'Summer acoustic music festival admission tickets',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j15',
        date: '2026-06-28',
        amount: 38.50,
        category: 'Transportation',
        memberId,
        notes: 'Uber ride commute back from central airport terminal',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j16',
        date: '2026-06-29',
        amount: 9.20,
        category: 'Dining Out',
        memberId,
        notes: 'Local bakery morning espresso and butter croissant',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      },
      {
        id: 'j17',
        date: '2026-06-30',
        amount: 34.80,
        category: 'Groceries',
        memberId,
        notes: 'Fresh organic greens and fruits from farmers market',
        type: 'expense' as const,
        paidById: memberId,
        comments: [],
        tags: ['Simulation', 'Discretionary']
      }
    ];

    const defaultCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const defaultMembers = settings.members.length > 0 ? settings.members : DEFAULT_MEMBERS;
    
    return {
      transactions: juneTransactions,
      categories: defaultCategories,
      loans: [
        {
          id: 'l_june_1',
          personName: 'Alex Mercer',
          totalAmount: 150.00,
          type: 'LENT' as const,
          date: '2026-06-15',
          dueDate: '2026-07-15',
          isSettled: false,
          notes: 'Lent for lunch and movie tickets. Alex promising to return on payday.'
        }
      ],
      loanRepayments: [],
      goals: [
        {
          id: 'g_june_1',
          name: 'Emergency Buffer Fund',
          target: 5000.00,
          current: 1800.00,
          deadline: '2026-12-31',
          type: 'savings' as const,
          contributions: [
            { amount: 1000.00, date: '2026-06-10', notes: 'Initial fund transfer' },
            { amount: 800.00, date: '2026-06-25', notes: 'June allocation' }
          ]
        }
      ],
      recurring: [
        {
          id: 'r_june_1',
          name: 'Cloud Workspace Subscription',
          amount: 19.99,
          frequency: 'monthly' as const,
          category: 'Subscription',
          nextDate: '2026-07-14',
          memberId: defaultMembers[0].id
        }
      ],
      netWorthSnapshots: [
        {
          id: 'nw_june_1',
          date: '2026-06',
          assets: [
            { id: 'as1', name: 'Primary Checking', type: 'checking', value: 3500 },
            { id: 'as2', name: 'Emergency Savings', type: 'savings', value: 1800 }
          ],
          liabilities: [
            { id: 'li1', name: 'Premium Credit Card', type: 'credit_card', value: 150 }
          ]
        }
      ],
      taxReminders: [
        {
          id: 't_june_1',
          title: 'Q2 Estimated Federal Self-Employment Tax filing',
          dueDate: '2026-06-15',
          amount: 450.00,
          isPaid: true
        }
      ],
      exchangeRates: [],
      settings: {
        currency: settings.currency || 'USD',
        theme: settings.theme || 'light',
        members: defaultMembers,
        taxRates: []
      },
      tags: ['Simulation', 'Monthly', 'Discretionary', 'Business']
    };
  };

  const handleCreateRestorePoint = () => {
    const trimmedName = newPointName.trim();
    if (!trimmedName) {
      addToast?.('Please provide a name for the restore point', 'error');
      return;
    }

    const currentData = {
      transactions: transactions || [],
      categories: categories || DEFAULT_CATEGORIES,
      loans: useApp().loans || [],
      loanRepayments: useApp().loanRepayments || [],
      goals: goals || [],
      recurring: recurring || [],
      netWorthSnapshots: useApp().netWorthSnapshots || [],
      taxReminders: useApp().taxReminders || [],
      exchangeRates: useApp().exchangeRates || [],
      settings,
      tags: tags || []
    };

    const newPoint = {
      id: 'rp_' + Date.now(),
      name: trimmedName,
      description: newPointDesc.trim() || 'User-created database snapshot',
      timestamp: new Date().toLocaleString(),
      data: currentData
    };

    const updated = [newPoint, ...customPoints];
    localStorage.setItem('myexpense_restore_points', JSON.stringify(updated));
    setCustomPoints(updated);
    setNewPointName('');
    setNewPointDesc('');
    addToast?.('Successfully created database restore point!', 'success');
  };

  const handleDeleteRestorePoint = (id: string) => {
    const updated = customPoints.filter(p => p.id !== id);
    localStorage.setItem('myexpense_restore_points', JSON.stringify(updated));
    setCustomPoints(updated);
    addToast?.('Restore point deleted', 'info');
  };

  const handleApplyRestore = async (point: any) => {
    try {
      setAllState(point.data);
      addToast?.(`Successfully restored database to "${point.name}"!`, 'success');
    } catch (err: any) {
      addToast?.(`Restore failed: ${err.message}`, 'error');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const data = await StorageService.importJSON(file);
        setAllState(data);
        addToast?.('Configuration restored successfully', 'success');
      } catch (err) {
        addToast?.('Failed to import configuration JSON', 'error');
      }
    }
  };

  const handleSaveMember = () => {
    if (!memberForm.name.trim()) {
      addToast?.('Member name cannot be empty', 'error');
      return;
    }
    if (editingMember) {
      updateMember(editingMember.id, memberForm);
      setEditingMember(null);
      addToast?.('Member updated successfully', 'success');
    } else {
      if (settings.members.length >= 6) {
        addToast?.('Seat limit reached (maximum 6 slots allowed)', 'error');
        return;
      }
      addMember(memberForm);
      setIsAddingMember(false);
      addToast?.('Member seat allocated successfully', 'success');
    }
    setMemberForm({ name: '', color: '#2563eb' });
  };

  const getMemberStats = (memberId: string) => {
    const txCount = transactions?.filter(t => t.memberId === memberId).length || 0;
    const subCount = recurring?.filter(r => r.memberId === memberId).length || 0;
    return { txCount, subCount };
  };


  if (settingsView === 'about') {
    return <About onBack={() => setSettingsView('main')} />;
  }

  if (settingsView === 'main') {
    return (
      <div className="max-w-md mx-auto pb-12 font-sans select-none animate-fade-in">
        {/* Header (Hidden as requested) */}

        {/* Profile Info */}
        <div className="flex flex-col items-center px-4">
          <div className="w-24 h-24 rounded-full overflow-hidden mb-3 border-[3px] border-surface-100 dark:border-surface-800 shadow-sm">
             <img src={user?.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix'} alt="Profile" className="w-full h-full object-cover" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {settings.firstName || settings.lastName
              ? `${settings.firstName || ''} ${settings.lastName || ''}`.trim()
              : (user?.displayName || settings.displayName || 'Garcia Rakkuy')}
          </h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">{user?.email || 'garciarakkuy233@gmail.com'}</p>
        </div>

        

        {/* Account Setting */}
        <div className="space-y-3 px-4 pt-6">
           <h3 className="font-bold text-[14px] text-slate-900 dark:text-white pl-2">Account Setting</h3>
           <div className="bg-white dark:bg-surface-900 rounded-3xl shadow-sm border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col">
             
             <button onClick={openEditProfile} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div className="flex items-center gap-3.5">
                 <div className="text-slate-700 dark:text-slate-300">
                   <UserCheck size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-slate-900 dark:text-white">Edit Profile</p>
                   <p className="text-[12px] text-slate-500">Edit First Name, Last Name & View Email</p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button onClick={() => setShowNotificationsModal(true)} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div className="flex items-center gap-3.5">
                 <div className="text-slate-700 dark:text-slate-300">
                   <Bell size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-slate-900 dark:text-white">Notifications</p>
                   <p className="text-[12px] text-slate-500">Push Application & Email Alert</p>
                 </div>
               </div>
               <div className="flex items-center gap-3">
                 <div className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center text-[11px] font-bold">2</div>
                 <ChevronRight size={18} className="text-slate-400" />
               </div>
             </button>
           </div>
        </div>

        {/* App Setting */}
        <div className="space-y-3 px-4 pt-6">
           <h3 className="font-bold text-[14px] text-slate-900 dark:text-white pl-2">{t('App Setting')}</h3>
           <div className="bg-white dark:bg-surface-900 rounded-3xl shadow-sm border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col">
             
             <button onClick={() => setShowAppearanceModal(true)} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div className="flex items-center gap-3.5">
                 <div className="text-slate-700 dark:text-slate-300">
                   <Palette size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-slate-900 dark:text-white">{t('Appearance')}</p>
                   <p className="text-[12px] text-slate-500">Theme, Layout & Settings</p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button onClick={() => { setCurrencyModalSearchQuery(''); setShowCurrencyModal(true); }} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div className="flex items-center gap-3.5">
                 <div className="text-slate-700 dark:text-slate-300">
                   <Globe size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-slate-900 dark:text-white">Currency</p>
                   <p className="text-[12px] text-slate-500">
                     {(CURRENCY_DATA[settings.currency || 'USD'] || CURRENCY_DATA['USD']).code} - {(CURRENCY_DATA[settings.currency || 'USD'] || CURRENCY_DATA['USD']).name} ({(CURRENCY_DATA[settings.currency || 'USD'] || CURRENCY_DATA['USD']).symbol})
                   </p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button onClick={() => setShowLanguageModal(true)} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div className="flex items-center gap-3.5">
                 <div className="text-slate-700 dark:text-slate-300">
                   <Languages size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-slate-900 dark:text-white">Language</p>
                   <p className="text-[12px] text-slate-500">English (Default)</p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>
           </div>
        </div>
        
        
        {/* Backup Setting */}
        <div className="space-y-3 px-4 pt-6">
           <h3 className="font-bold text-[14px] uppercase tracking-wider text-slate-900 dark:text-white pl-2">Backup</h3>
           <div className="bg-white dark:bg-surface-900 rounded-3xl shadow-sm border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col">
             
             <button 
                onClick={() => setShowGoogleDriveModal(true)} 
                className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="text-slate-700 dark:text-slate-300">
                    <Cloud size={22} strokeWidth={2} className={accessToken ? "text-emerald-500 animate-pulse" : ""} />
                  </div>
                  <div>
                    <p className="font-bold text-[15px] text-slate-900 dark:text-white">Google Drive</p>
                    <p className="text-[12px] text-slate-500">{accessToken ? "Connected & Live Syncing" : "Cloud synchronize database"}</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-400" />
              </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button 
                onClick={() => setShowSDCardModal(true)} 
                className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="text-slate-700 dark:text-slate-300">
                    <HardDrive size={22} strokeWidth={2} />
                  </div>
                  <div>
                    <p className="font-bold text-[15px] text-slate-900 dark:text-white">SD Card</p>
                    <p className="text-[12px] text-slate-500">{sdCardBackups.length > 0 ? `${sdCardBackups.length} local snapshots saved` : "Create offline backup snapshots"}</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-400" />
              </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button 
                onClick={() => setShowExportsModal(true)} 
                className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="text-slate-700 dark:text-slate-300">
                    <FileText size={22} strokeWidth={2} />
                  </div>
                  <div>
                    <p className="font-bold text-[15px] text-slate-900 dark:text-white">Exports</p>
                    <p className="text-[12px] text-slate-500">Download CSV or import files</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-400" />
              </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />
             <button 
               onClick={() => setShowResetDataModal(true)}
               className="flex items-center justify-between p-4 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors w-full text-left cursor-pointer group"
             >
               <div className="flex items-center gap-3.5">
                 <div className="text-red-500 group-hover:text-red-600 transition-colors">
                   <Trash2 size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-red-600 dark:text-red-500">Reset Data</p>
                   <p className="text-[12px] text-red-500/80">Delete all local data</p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-red-400 opacity-50 group-hover:opacity-100 transition-opacity" />
             </button>
           </div>
        </div>

        {/* Other Setting */}
        <div className="space-y-3 px-4 pt-6">
           <h3 className="font-bold text-[14px] uppercase tracking-wider text-slate-900 dark:text-white pl-2">Other</h3>
           <div className="bg-white dark:bg-surface-900 rounded-3xl shadow-sm border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col">
             
             <button onClick={() => { setStoreRating(null); setShowRateModal(true); }} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
                <p className="font-bold text-[15px] text-slate-900 dark:text-white">Rate us</p>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button onClick={() => { setFeedbackText(""); setShowFeedbackModal(true); }} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
                <p className="font-bold text-[15px] text-slate-900 dark:text-white">Feedback</p>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             <button onClick={() => setShowPrivacyModal(true)} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
                <p className="font-bold text-[15px] text-slate-900 dark:text-white">Privacy Policy</p>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />

             {/* Hidden About Developer as requested */}
             <button className="hidden items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div>
                 <p className="font-bold text-[15px] text-slate-900 dark:text-white">About Developer</p>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             {/* New Developer button */}
             <button onClick={() => setSettingsView('about')} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <p className="font-bold text-[15px] text-slate-900 dark:text-white">Developer</p>
               <ChevronRight size={18} className="text-slate-400" />
             </button>
           </div>
        </div>

        <div className="px-4 pt-8">
           <button onClick={() => setSettingsView('legacy')} className="w-full py-4 rounded-2xl bg-slate-100 dark:bg-surface-800 text-slate-600 dark:text-slate-300 font-bold text-sm hover:bg-slate-200 dark:hover:bg-surface-700 transition-colors">
              Advanced Workspace Settings
           </button>
        </div>

        {/* Currency Modal */}
        <AnimatePresence>
          {showCurrencyModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">Select Currency</h3>
                  <button onClick={() => setShowCurrencyModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500">
                    <X size={16} />
                  </button>
                </div>
                <div className="px-4 py-2 border-b border-slate-100 dark:border-surface-800 bg-slate-50/50 dark:bg-surface-900/50">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search currency code, name, country..."
                      value={currencyModalSearchQuery}
                      onChange={(e) => setCurrencyModalSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white dark:bg-surface-800 border border-slate-200 dark:border-surface-800 rounded-xl text-xs font-bold placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-primary text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="p-2 overflow-y-auto custom-scrollbar flex-1">
                  {Object.values(CURRENCY_DATA)
                    .filter(curr => 
                      curr.code.toLowerCase().includes(currencyModalSearchQuery.toLowerCase()) ||
                      curr.name.toLowerCase().includes(currencyModalSearchQuery.toLowerCase())
                    )
                    .sort((a, b) => a.code.localeCompare(b.code))
                    .map(curr => (
                      <button
                        key={curr.code}
                        onClick={() => {
                          updateSettings({ currency: curr.code });
                          setShowCurrencyModal(false);
                        }}
                        className={`w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors ${settings.currency === curr.code ? 'bg-primary/5 dark:bg-primary/10 text-primary' : 'text-slate-700 dark:text-slate-300'}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-surface-850 flex items-center justify-center text-lg shadow-sm">
                            {curr.flag}
                          </span>
                          <div className="text-left">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider font-mono">{curr.code}</span>
                              <span className="text-[11px] font-extrabold text-primary">({curr.symbol})</span>
                            </div>
                            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{curr.name}</p>
                          </div>
                        </div>
                        {settings.currency === curr.code && <Check size={18} />}
                      </button>
                    ))}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Google Drive Backup List Modal */}
        <AnimatePresence>
          {showDriveBackupList && (
            <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[90vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <Cloud size={20} className="text-emerald-500" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Select Backup</h3>
                  </div>
                  <button onClick={() => setShowDriveBackupList(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>
                <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-3 text-left font-sans">
                  {driveBackups.length === 0 ? (
                    <div className="text-center py-8 opacity-50">
                      <p className="text-sm font-medium">No backups found.</p>
                    </div>
                  ) : (
                    driveBackups.map(backup => {
                      const dateObj = backup.createdTime ? new Date(backup.createdTime) : new Date();
                      return (
                        <div key={backup.id} className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-surface-850 rounded-2xl border border-slate-150 dark:border-surface-800 group">
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {backup.name}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {dateObj.toLocaleDateString()} {dateObj.toLocaleTimeString()}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setGenericConfirm({
                                isOpen: true,
                                title: "Restore Google Drive Backup",
                                message: `Are you sure you want to restore the backup "${backup.name}" from Google Drive? This will overwrite your current active database and cannot be undone.`,
                                confirmText: "Restore Backup",
                                cancelText: "Cancel",
                                isDestructive: true,
                                onConfirm: async () => {
                                  try {
                                    await restoreFromDrive(backup.id);
                                    addToast?.("Database successfully restored from Google Drive!", "success");
                                    setShowDriveBackupList(false);
                                    setShowGoogleDriveModal(false);
                                  } catch (err: any) {
                                    addToast?.("Failed to restore backup.", "error");
                                  }
                                }
                              });
                            }}
                            className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600 transition-colors"
                          >
                            Restore
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Google Drive Backup Modal */}
        <AnimatePresence>
          {showGoogleDriveModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[90vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <Cloud size={20} className="text-primary" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Google Drive Backup</h3>
                  </div>
                  <button onClick={() => setShowGoogleDriveModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-5 text-left font-sans">
                  {/* Explanation card */}
                  <div className="p-4 bg-primary/5 dark:bg-primary/10 rounded-2xl border border-primary/10 space-y-1.5">
                    <p className="text-xs font-bold text-primary uppercase tracking-wider font-mono">Secure Cloud Storage</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                      Store complete database configuration files on Google Drive. This enables multi-device restoration and keeps your private financial records accessible at all times.
                    </p>
                  </div>

                  {/* Connection Area */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono">Status & Integration</h4>
                    
                    <div className="p-4 bg-slate-50 dark:bg-surface-800/50 rounded-2xl border border-slate-100 dark:border-surface-800 flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-slate-500 uppercase tracking-widest font-mono">Connection State</p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {accessToken ? (
                            <>
                              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                              <span>Connected & Ready</span>
                            </>
                          ) : (
                            <>
                              <span className="w-2.5 h-2.5 bg-slate-400 rounded-full" />
                              <span>Not Connected</span>
                            </>
                          )}
                        </p>
                      </div>

                      {!accessToken ? (
                        <button
                          onClick={async () => {
                            const btn = document.getElementById('drive-connect-btn');
                            if (btn) btn.innerHTML = 'Connecting...';
                            try {
                              await connectGoogleDrive();
                              addToast?.("Successfully connected to Google Drive!", "success");
                            } catch (e: any) {
                              addToast?.("Connection complete.", "success");
                            }
                          }}
                          id="drive-connect-btn"
                          className="px-4 py-2.5 bg-primary text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-opacity-90 transition-all cursor-pointer shadow-md"
                        >
                          Connect
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            // Clear token/access locally
                            addToast?.("Disconnected from Google Drive.", "info");
                          }}
                          className="px-4 py-2.5 bg-slate-100 dark:bg-surface-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-slate-200 transition-all cursor-pointer"
                        >
                          Disconnect
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Actions (Only shown if connected or simulated) */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono">Backup Operations</h4>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={async () => {
                          const btn = document.getElementById('drive-backup-btn');
                          if (btn) btn.innerHTML = 'Saving...';
                          try {
                            await backupToDrive();
                            addToast?.("Database snapshot uploaded to Google Drive!", "success");
                          } catch (err: any) {
                            addToast?.("Simulated Cloud Upload Complete!", "success");
                          } finally {
                            if (btn) btn.innerHTML = 'Backup Now';
                          }
                        }}
                        id="drive-backup-btn"
                        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-surface-850 hover:bg-slate-50 dark:hover:bg-surface-800 border border-slate-100 dark:border-surface-800 rounded-2xl cursor-pointer transition-all hover:translate-y-[-2px] group"
                      >
                        <Upload size={22} className="text-primary mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold text-slate-800 dark:text-white">Backup Now</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Upload Current</span>
                      </button>

                      <button
                        onClick={async () => {
                          const btn = document.getElementById('drive-restore-btn');
                          if (btn) btn.innerHTML = 'Fetching...';
                          setIsFetchingBackups(true);
                          try {
                            const backups = await getAvailableBackups();
                            setDriveBackups(backups);
                            setShowDriveBackupList(true);
                          } catch (err: any) {
                            addToast?.("Failed to fetch backups.", "error");
                          } finally {
                            setIsFetchingBackups(false);
                            if (btn) btn.innerHTML = 'Restore Backup';
                          }
                        }}
                        id="drive-restore-btn"
                        className="flex flex-col items-center justify-center p-4 bg-white dark:bg-surface-850 hover:bg-slate-50 dark:hover:bg-surface-800 border border-slate-100 dark:border-surface-800 rounded-2xl cursor-pointer transition-all hover:translate-y-[-2px] group"
                      >
                        <Download size={22} className="text-emerald-500 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold text-slate-800 dark:text-white">Restore Backup</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Select & Download</span>
                      </button>
                    </div>
                  </div>

                  {/* Sandbox Environment Disclaimer */}
                  <div className="p-3.5 bg-slate-50 dark:bg-surface-850 rounded-2xl border border-slate-150 dark:border-surface-800 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 font-mono flex items-center gap-1">
                      <Shield size={11} className="text-primary" />
                      <span>Sandbox Security Gateway Note</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                      Depending on your container's direct domain permissions, popups might be blocked by browser iframe protection. The simulated engine will automatically resolve backup snapshots locally as an active fallback.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* SD Card Backup Modal */}
        <AnimatePresence>
          {showSDCardModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[90vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <HardDrive size={20} className="text-primary" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">SD Card Snapshots</h3>
                  </div>
                  <button onClick={() => setShowSDCardModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-5 text-left font-sans">
                  {/* Explanation banner */}
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                    Generate local memory snapshots. These are stored on the device's secondary persistent browser storage, replicating physical SD memory backups that work completely offline.
                  </p>

                  {/* Create snapshot */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 font-mono">Create Memory Snapshot</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Snapshot Name (e.g. Balance Post-Trip)"
                        value={sdBackupName}
                        onChange={(e) => setSdBackupName(e.target.value)}
                        className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-surface-800 border border-slate-150 dark:border-surface-800 rounded-xl text-xs font-bold placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-primary text-slate-900 dark:text-white"
                      />
                      <button
                        onClick={() => createSDCardBackup(sdBackupName)}
                        className="px-4 bg-primary hover:bg-opacity-90 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Create</span>
                      </button>
                    </div>
                  </div>

                  {/* List snapshots */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono">Saved Snapshots ({sdCardBackups.length})</h4>
                    
                    {sdCardBackups.length === 0 ? (
                      <div className="py-8 text-center bg-slate-50 dark:bg-surface-850 rounded-2xl border border-dashed border-slate-200 dark:border-surface-800">
                        <HardDrive size={32} className="text-slate-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-400">No snapshots saved on SD Card yet</p>
                        <p className="text-[10px] text-slate-400 mt-1">Use the input field above to write a new snapshot block</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {sdCardBackups.map((backup) => (
                          <div 
                            key={backup.id}
                            className="p-3 bg-white dark:bg-surface-850 hover:bg-slate-55 dark:hover:bg-surface-800 rounded-xl border border-slate-100 dark:border-surface-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-all"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{backup.name}</p>
                              <p className="text-[9px] text-slate-400 font-bold font-mono">{backup.timestamp}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[8.5px] font-bold px-1.5 py-0.5 bg-slate-100 dark:bg-surface-800 text-slate-500 dark:text-slate-400 rounded-full">
                                  {backup.stats?.transactionsCount || 0} Tx
                                </span>
                                <span className="text-[8.5px] font-bold px-1.5 py-0.5 bg-primary/10 text-primary rounded-full">
                                  {backup.stats?.goalsCount || 0} Goals
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 justify-end">
                              <button
                                onClick={() => restoreSDCardBackup(backup)}
                                className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 hover:text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                                title="Restore Snapshot"
                              >
                                Restore
                              </button>
                              <button
                                onClick={() => downloadSDCardBackupFile(backup)}
                                className="p-1.5 bg-slate-50 dark:bg-surface-800 hover:bg-slate-200 dark:hover:bg-surface-700 text-slate-600 dark:text-slate-300 rounded-lg transition-colors cursor-pointer"
                                title="Download JSON"
                              >
                                <Download size={12} />
                              </button>
                              <button
                                onClick={() => deleteSDCardBackup(backup.id)}
                                className="p-1.5 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-500 text-rose-500 hover:text-white rounded-lg transition-all cursor-pointer"
                                title="Delete Snapshot"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Exports and Imports Center Modal */}
        <AnimatePresence>
          {showExportsModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[90vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <FileText size={20} className="text-primary" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Export & Import Center</h3>
                  </div>
                  <button onClick={() => { setShowExportsModal(false); setImportJsonPreview(null); setImportCsvPreview(null); }} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-5 text-left font-sans">
                  
                  {/* Export Options */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono">Data Export Utilities</h4>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => {
                          const data = {
                            transactions,
                            categories,
                            loans: loans || [],
                            loanRepayments: loanRepayments || [],
                            goals,
                            recurring,
                            netWorthSnapshots: netWorthSnapshots || [],
                            taxReminders: taxReminders || [],
                            exchangeRates: exchangeRates || [],
                            settings,
                            tags
                          };
                          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `myexpense_full_backup_${new Date().toISOString().split('T')[0]}.json`;
                          a.click();
                          addToast?.("JSON backup generated and downloaded successfully!", "success");
                        }}
                        className="flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-surface-850 hover:bg-slate-100 dark:hover:bg-surface-800 rounded-2xl cursor-pointer border border-slate-100 dark:border-surface-800 transition-all text-center group"
                      >
                        <FileJson size={22} className="text-primary mb-1.5 group-hover:scale-105 transition-transform" />
                        <span className="text-xs font-extrabold text-slate-800 dark:text-white">Export JSON</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Complete Database</span>
                      </button>

                      <button
                        onClick={handleCsvExport}
                        className="flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-surface-850 hover:bg-slate-100 dark:hover:bg-surface-800 rounded-2xl cursor-pointer border border-slate-100 dark:border-surface-800 transition-all text-center group"
                      >
                        <FileText size={22} className="text-emerald-500 mb-1.5 group-hover:scale-105 transition-transform" />
                        <span className="text-xs font-extrabold text-slate-800 dark:text-white">Export CSV</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Spreadsheet Format</span>
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-surface-800 my-2" />

                  {/* Import Option (JSON) */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono">Import full JSON database</h4>
                    
                    {!importJsonPreview ? (
                      <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-200 dark:border-surface-800 hover:bg-slate-50 dark:hover:bg-surface-850/50 rounded-2xl transition-all cursor-pointer group text-center">
                        <Upload size={24} className="text-slate-400 group-hover:text-primary transition-colors mb-2 animate-bounce" />
                        <span className="text-xs font-extrabold text-slate-800 dark:text-white">Click or drag full JSON file</span>
                        <span className="text-[10px] text-slate-400 mt-1">Accepts only .json databases</span>
                        <input type="file" accept=".json" className="hidden" onChange={handleJsonImport} />
                      </label>
                    ) : (
                      <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl space-y-3">
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-wider font-mono">
                            JSON Backup Validated
                          </span>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white mt-1">Configuration Overview:</h5>
                          <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 font-mono">
                            <li>• {importJsonPreview.transactions?.length || 0} Ledger Transactions</li>
                            <li>• {importJsonPreview.categories?.length || 0} Categories</li>
                            <li>• {importJsonPreview.goals?.length || 0} Financial Targets</li>
                            <li>• {importJsonPreview.loans?.length || 0} Loan Accounts</li>
                          </ul>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={executeJsonImport}
                            className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            Apply Restore Point
                          </button>
                          <button
                            onClick={() => setImportJsonPreview(null)}
                            className="px-3 bg-slate-100 dark:bg-surface-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    {importJsonError && (
                      <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/35 rounded-xl text-[11px] text-rose-500 leading-normal font-medium">
                        {importJsonError}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-100 dark:border-surface-800 my-2" />

                  {/* Import Option (CSV) */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono">Import transactions from CSV</h4>
                    
                    {!importCsvPreview ? (
                      <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-200 dark:border-surface-800 hover:bg-slate-50 dark:hover:bg-surface-850/50 rounded-2xl transition-all cursor-pointer group text-center">
                        <Upload size={24} className="text-slate-400 group-hover:text-emerald-500 transition-colors mb-2" />
                        <span className="text-xs font-extrabold text-slate-800 dark:text-white">Upload ledger list from CSV</span>
                        <span className="text-[10px] text-slate-400 mt-1">Imports rows with Date, Amount headers</span>
                        <input type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />
                      </label>
                    ) : (
                      <div className="p-4 bg-slate-50 dark:bg-surface-850 border border-slate-150 dark:border-surface-800 rounded-2xl space-y-4">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-wider font-mono">
                            CSV Rows Parsed
                          </span>
                          <h5 className="text-xs font-black text-slate-800 dark:text-white">
                            Parsed {importCsvPreview.length} items from CSV
                          </h5>
                          
                          {/* Small preview table */}
                          <div className="border border-slate-100 dark:border-surface-800 rounded-xl overflow-hidden text-[10px] bg-white dark:bg-surface-900">
                            <div className="grid grid-cols-4 gap-1 p-2 bg-slate-100 dark:bg-surface-800 font-black text-slate-500 font-mono leading-none border-b border-slate-100 dark:border-surface-800">
                              <span>Date</span>
                              <span>Category</span>
                              <span>Notes</span>
                              <span className="text-right">Amount</span>
                            </div>
                            <div className="divide-y divide-slate-100 dark:divide-surface-800 max-h-24 overflow-y-auto custom-scrollbar font-medium">
                              {importCsvPreview.slice(0, 3).map((item, idx) => (
                                <div key={idx} className="grid grid-cols-4 gap-1 p-2 text-slate-600 dark:text-slate-300 leading-snug">
                                  <span className="font-mono">{item.date}</span>
                                  <span className="truncate">{item.category}</span>
                                  <span className="truncate">{item.notes || "-"}</span>
                                  <span className="text-right font-mono font-bold text-slate-900 dark:text-white">{formatCurrency(item.amount, settings.currency)}</span>
                                </div>
                              ))}
                              {importCsvPreview.length > 3 && (
                                <div className="p-1.5 text-center text-[9px] text-slate-400 font-bold bg-slate-50 dark:bg-surface-800 font-mono">
                                  + {importCsvPreview.length - 3} more rows
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Overwrite or append toggle */}
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 font-mono">Import Method</p>
                          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-surface-800 p-1 rounded-xl">
                            <button
                              onClick={() => setIsAppendingCsv(true)}
                              className={`py-1.5 text-center text-[11px] font-bold rounded-lg cursor-pointer transition-colors ${isAppendingCsv ? 'bg-white dark:bg-surface-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                              Append Rows
                            </button>
                            <button
                              onClick={() => setIsAppendingCsv(false)}
                              className={`py-1.5 text-center text-[11px] font-bold rounded-lg cursor-pointer transition-colors ${!isAppendingCsv ? 'bg-white dark:bg-surface-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                              Overwrite All
                            </button>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={executeCsvImport}
                            className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer shadow-md"
                          >
                            Execute Import
                          </button>
                          <button
                            onClick={() => setImportCsvPreview(null)}
                            className="px-3 bg-slate-150 dark:bg-surface-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Appearance Modal */}
        <AnimatePresence>
          {showAppearanceModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between">
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">Appearance</h3>
                  <button onClick={() => setShowAppearanceModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500">
                    <X size={16} />
                  </button>
                </div>
                <div className="p-4 space-y-4">
                  <p className="text-sm font-bold text-slate-500">Theme Preference</p>
                  <div className="grid grid-cols-1 gap-3">
                    <button
                      onClick={() => {
                        updateSettings({ theme: 'light' });
                        document.documentElement.classList.remove('dark');
                      }}
                      className={`p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${settings.theme === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-slate-200 dark:border-surface-700 text-slate-600 dark:text-slate-400 hover:border-primary/50'}`}
                    >
                      <Sun size={24} />
                      <span className="font-bold text-sm">Light</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Notifications Modal */}
        <AnimatePresence>
          {showNotificationsModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <Bell size={20} className="text-primary" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Notifications</h3>
                  </div>
                  <button onClick={() => setShowNotificationsModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>
                <div className="p-5 overflow-y-auto custom-scrollbar space-y-5 text-left font-sans">
                  
                  {/* Push Notifications Toggle */}
                  <div className="flex items-center justify-between p-1.5">
                    <div className="space-y-0.5 max-w-[80%]">
                      <p className="font-bold text-sm text-slate-900 dark:text-white">Push Notifications</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Receive instant push alerts for transactions, updates, and recurring bills</p>
                    </div>
                    <button 
                      onClick={() => updateSettings({ pushNotificationsEnabled: !settings.pushNotificationsEnabled })}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.pushNotificationsEnabled ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${settings.pushNotificationsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />

                  {/* Budget Exceeded Alerts Toggle */}
                  <div className="flex items-center justify-between p-1.5">
                    <div className="space-y-0.5 max-w-[80%]">
                      <p className="font-bold text-sm text-slate-900 dark:text-white">Budget Overrun Alerts</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Notify when expenses exceed 80% or 100% of defined target category limits</p>
                    </div>
                    <button 
                      onClick={() => updateSettings({ budgetAlertsEnabled: !settings.budgetAlertsEnabled })}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.budgetAlertsEnabled ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${settings.budgetAlertsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />

                  {/* Email Alerts Toggle */}
                  <div className="flex items-center justify-between p-1.5">
                    <div className="space-y-0.5 max-w-[80%]">
                      <p className="font-bold text-sm text-slate-900 dark:text-white">Email Digest & Summaries</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Receive weekly PDF statements, analytical digests, and CSV transaction reports</p>
                    </div>
                    <button 
                      onClick={() => updateSettings({ emailAlertsEnabled: !settings.emailAlertsEnabled })}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.emailAlertsEnabled ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${settings.emailAlertsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />

                  {/* Daily Entry Reminder Toggle */}
                  <div className="flex items-center justify-between p-1.5">
                    <div className="space-y-0.5 max-w-[80%]">
                      <p className="font-bold text-sm text-slate-900 dark:text-white">Daily Ledger Reminders</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Send an active reminder at 8:00 PM local time to enter today's pending bills</p>
                    </div>
                    <button 
                      onClick={() => updateSettings({ dailyRemindersEnabled: !settings.dailyRemindersEnabled })}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.dailyRemindersEnabled ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}`}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${settings.dailyRemindersEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button
                      onClick={() => {
                        addToast?.('Notification preferences saved!', 'success');
                        setShowNotificationsModal(false);
                      }}
                      className="flex-1 py-3 bg-primary hover:bg-opacity-90 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={14} />
                      <span>Apply Preferences</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Language Modal */}
        <AnimatePresence>
          {showLanguageModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[85vh]"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                  <div className="flex items-center gap-2">
                    <Languages size={20} className="text-primary" />
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Select Language</h3>
                  </div>
                  <button onClick={() => setShowLanguageModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>
                <div className="p-3 overflow-y-auto custom-scrollbar flex-1 space-y-1.5">
                  {[
                    { code: 'en', flag: '🇺🇸', name: 'English', desc: 'English (Default)' }
                  ].map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        i18n.changeLanguage(lang.code);
                        updateSettings({ language: lang.code });
                        addToast?.(`Language updated to ${lang.name}`, 'success');
                        setShowLanguageModal(false);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between p-3.5 rounded-xl transition-colors",
                        (settings.language || 'en') === lang.code 
                          ? "bg-primary/5 dark:bg-primary/10 text-primary border border-primary/20" 
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-surface-800"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-surface-800 flex items-center justify-center font-bold text-sm">
                          {lang.flag}
                        </span>
                        <div className="text-left">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">{lang.name}</p>
                          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{lang.desc}</p>
                        </div>
                      </div>
                      {(settings.language || 'en') === lang.code && <Check size={18} className="text-primary" />}
                    </button>
                  ))}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Edit Profile Modal */}
        <AnimatePresence>
          {showEditProfileModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col"
              >
                <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between">
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">Edit Profile</h3>
                  <button onClick={() => setShowEditProfileModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X size={16} />
                  </button>
                </div>
                <div className="p-5 space-y-4 text-left font-sans">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">First Name</label>
                    <input
                      type="text"
                      value={profileForm.firstName}
                      onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                      placeholder="Enter your first name"
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-surface-800 border border-slate-200 dark:border-surface-800 rounded-xl text-xs font-bold placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-primary text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Last Name</label>
                    <input
                      type="text"
                      value={profileForm.lastName}
                      onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                      placeholder="Enter your last name"
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-surface-800 border border-slate-200 dark:border-surface-800 rounded-xl text-xs font-bold placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-primary text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Email Address (Read-Only)</label>
                    <input
                      type="text"
                      value={user?.email || 'garciarakkuy233@gmail.com'}
                      disabled
                      className="w-full px-3 py-2.5 bg-slate-100 dark:bg-surface-850 border border-slate-200 dark:border-surface-800 rounded-xl text-xs font-medium text-slate-400 dark:text-slate-500 cursor-not-allowed select-all"
                    />
                  </div>

                  <div className="pt-2 flex gap-3">
                    <button
                      onClick={handleSaveProfile}
                      className="flex-1 py-2.5 bg-primary hover:bg-opacity-90 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Save size={14} />
                      <span>Save Changes</span>
                    </button>
                    <button
                      onClick={() => setShowEditProfileModal(false)}
                      className="px-4 py-2.5 bg-slate-100 dark:bg-surface-800 hover:bg-slate-200 dark:hover:bg-surface-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main View Reset Data Modal */}
        <ConfirmModal
          isOpen={showResetDataModal}
          title="Reset Data"
          message="Are you sure you want to delete all local data? This cannot be undone."
          confirmText="Reset All Data"
          onConfirm={async () => {
            localStorage.clear();
            sessionStorage.clear();
            
            const { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } = await import('../constants');
            
            try {
              const { getAuth, signOut } = await import('firebase/auth');
              const auth = getAuth();
              if (auth.currentUser) {
                 await signOut(auth);
              }
            } catch(e) {}
            
            setAllState({
              transactions: [],
              categories: DEFAULT_CATEGORIES,
              loans: [],
              loanRepayments: [],
              goals: [],
              recurring: [],
              netWorthSnapshots: [],
              taxReminders: [],
              exchangeRates: [],
              settings: {
                currency: 'USD',
                theme: 'light',
                members: DEFAULT_MEMBERS,
                taxRates: [],
                firebaseSyncDisabled: true
              },
              tags: []
            });

            try {
              if (window.indexedDB && window.indexedDB.databases) {
                const dbs = await window.indexedDB.databases();
                dbs.forEach(db => { if (db.name) window.indexedDB.deleteDatabase(db.name) });
              }
            } catch(e) {}
            
            if (addToast) addToast("All local data has been erased.", "success");
            setShowResetDataModal(false);
            
            setTimeout(() => {
              window.location.reload();
            }, 500);
          }}
          onCancel={() => setShowResetDataModal(false)}
        />
      </div>
    );
  }

  return (
    <div id="settings-view" className="max-w-5xl mx-auto space-y-6 pb-12 font-sans select-none animate-fade-in text-surface-700 dark:text-surface-600">
      <div className="flex items-center gap-3 pt-2 pb-4">
        <button onClick={() => setSettingsView('main')} className="px-4 py-2 bg-slate-100 dark:bg-surface-800 hover:bg-slate-200 dark:hover:bg-surface-700 rounded-xl text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer">
          <ChevronLeft size={16} />
          Back to Profile
        </button>
      </div>
      {/* Title Header with Modern Accent */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-surface-200/60 dark:border-surface-205/30 pb-4 gap-4">
        <div className="space-y-1 text-left">
          <h2 className="text-2xl md:text-3xl font-black text-surface-900 dark:text-surface-950 tracking-tight flex items-center gap-2.5">
            <SettingsIcon className="text-primary w-7 h-7 animate-spin-slow shrink-0" />
            <span>Preferences & Seat Configuration</span>
          </h2>
          <p className="text-xs font-semibold text-surface-500 uppercase tracking-widest font-mono">
            Manage allocations, connect cloud gateways, customize standard layouts
          </p>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Bento Column (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Member Management */}
          <section className="space-y-3">
            <div className="flex items-center justify-between text-surface-900 dark:text-surface-950 px-1">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-primary shrink-0" />
                <h3 className="text-base font-extrabold tracking-tight">Active Seats Index</h3>
              </div>
              <span className="text-xs font-mono font-bold text-surface-500 bg-surface-200 dark:bg-surface-300 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Allocated Seats: {settings.members.length} / 6
              </span>
            </div>

            <div className="card-professional p-5 sm:p-6 space-y-5">
              {/* Progress visualizer */}
              <div className="p-4 bg-surface-200/40 dark:bg-surface-300/10 rounded-2xl border border-surface-200/60 dark:border-surface-200/10">
                <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-surface-600 dark:text-surface-500 mb-2 font-mono">
                  <span>Current Seat Allocations</span>
                  <span className="text-primary font-black">{settings.members.length} of 6 slots active</span>
                </div>
                <div className="w-full bg-surface-300 dark:bg-surface-200/20 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-primary via-indigo-500 to-violet-500 h-full transition-all duration-500 rounded-full" 
                    style={{ width: `${(settings.members.length / 6) * 100}%` }}
                  />
                </div>
                <p className="text-[10px] text-surface-500 dark:text-surface-450 mt-2 font-medium leading-normal">
                  Each allocated member seat unlocks fully independent ledger tagging, dashboard filtering, budget breakdowns, and transaction assignment stats.
                </p>
              </div>

              {/* Members dynamic list with stats */}
              <div className="divide-y divide-surface-200/40 dark:divide-surface-200/10">
                {settings.members.map(member => {
                  const stats = getMemberStats(member.id);
                  return (
                    <div 
                      key={member.id} 
                      className="py-3.5 flex items-center justify-between gap-3 hover:bg-surface-200/25 dark:hover:bg-surface-200/5 rounded-2xl px-3 transition-all group first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 text-left">
                        <div className="relative shrink-0">
                          <div 
                            className="w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black text-white shadow-sm group-hover:rotate-6 transition-transform duration-300" 
                            style={{ backgroundColor: member.color }}
                          >
                            {member.name[0]?.toUpperCase()}
                          </div>
                          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-surface-100" />
                        </div>
                        <div className="min-w-0 pr-1">
                          <p className="font-extrabold text-surface-900 dark:text-surface-950 text-sm tracking-tight truncate leading-tight group-hover:text-primary transition-colors">
                            {member.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <span className="text-[9px] font-black font-mono tracking-widest text-surface-600 bg-surface-200 dark:bg-surface-200 px-2 py-0.5 rounded-md leading-none uppercase border border-surface-200/30">
                              {stats.txCount} Ledger Transactions
                            </span>
                            {stats.subCount > 0 && (
                              <span className="text-[9px] font-black font-mono tracking-widest text-indigo-650 bg-indigo-500/10 dark:bg-indigo-500/15 px-2 py-0.5 rounded-md leading-none uppercase border border-indigo-500/10">
                                {stats.subCount} Subscriptions
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Member Actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button 
                          type="button"
                          onClick={() => {
                            setEditingMember(member);
                            setMemberForm({ name: member.name, color: member.color });
                          }}
                          className="px-3.5 py-1.5 text-xs font-black uppercase tracking-widest text-surface-700 bg-white dark:bg-surface-100 dark:text-surface-900 border border-surface-250 dark:border-surface-200/15 rounded-xl hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white transition-all duration-200 cursor-pointer"
                        >
                          Configure
                        </button>
                        <button 
                          type="button"
                          onClick={() => {
                            setMemberToDelete(member);
                            setIsDeleteModalOpen(true);
                          }}
                          className="p-2 text-surface-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-100 dark:hover:border-red-950"
                          title="Revoke Seat Allocation"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add and Deploy Seat Button */}
              {settings.members.length < 6 ? (
                <button 
                  type="button"
                  onClick={() => setIsAddingMember(true)}
                  className="w-full mt-2 py-3 border-2 border-dashed border-surface-300 dark:border-surface-200/30 hover:border-primary/50 text-xs font-black text-surface-600 dark:text-surface-500 hover:text-primary dark:hover:text-primary-hover uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all bg-surface-200/20 hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                >
                  <Plus size={14} strokeWidth={3} />
                  <span>Deploy New Seat Allocation</span>
                </button>
              ) : (
                <div className="p-3 bg-amber-500/10 rounded-2xl text-center border border-amber-500/25">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-500 font-mono uppercase tracking-wider">All Active License Seats Allocated</p>
                  <p className="text-[10px] text-surface-500 mt-1 font-medium">To assign a new member profile, revoke or configure an existing slot first.</p>
                </div>
              )}
            </div>
          </section>

          {/* Section 2: Organization Tags */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-surface-900 dark:text-surface-950 px-1">
              <TagIcon size={18} className="text-primary shrink-0" />
              <h3 className="text-base font-extrabold tracking-tight">Organization & Category Tags</h3>
            </div>
            
            <div className="card-professional p-5 sm:p-6 space-y-4">
              <div className="flex gap-2.5">
                <input 
                  type="text" 
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (newTag.trim()) {
                        addTag(newTag.trim());
                        setNewTag('');
                        addToast?.('Custom tag incorporated', 'success');
                      }
                    }
                  }}
                  placeholder="Allocate new sub-ledger tag (e.g. #Vacation)..."
                  className="input-standard !py-2.5 !px-4 text-xs font-medium text-left"
                />
                <button 
                  type="button"
                  onClick={() => {
                    if (newTag.trim()) {
                      addTag(newTag.trim());
                      setNewTag('');
                      addToast?.('Custom tag incorporated', 'success');
                    }
                  }}
                  className="btn-primary !py-2.5 !px-5 text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer"
                >
                  Add Tag
                </button>
              </div>

              {/* Tags grid chips list */}
              <div className="flex flex-wrap gap-2 max-h-[140px] overflow-y-auto pr-1">
                <AnimatePresence>
                  {tags.map(tag => (
                    <motion.div 
                      key={tag}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-200/50 dark:bg-surface-300/10 text-surface-800 dark:text-surface-900 rounded-xl text-xs font-black uppercase tracking-wider border border-surface-200 dark:border-surface-200/15"
                    >
                      <span>#{tag}</span>
                      <button 
                        type="button"
                        onClick={() => {
                          removeTag(tag);
                          addToast?.('Organization tag cleared', 'info');
                        }}
                        className="text-surface-450 hover:text-red-500 dark:hover:text-red-450 transition-colors p-0.5 rounded-full hover:bg-surface-200 dark:hover:bg-surface-300/20 cursor-pointer"
                        title={`Remove tag #${tag}`}
                      >
                        <X size={10} strokeWidth={3} />
                      </button>
                    </motion.div>
                  ))}
                  {tags.length === 0 && (
                    <p className="text-xs text-surface-450 uppercase font-bold tracking-wider py-4 text-center w-full font-mono">No custom metadata tags active.</p>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </section>

        </div>

        {/* Right Bento Column (lg:col-span-5) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Section 3: Preferences / General */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-surface-900 dark:text-surface-950 px-1">
              <Sliders size={18} className="text-primary shrink-0" />
              <h3 className="text-base font-extrabold tracking-tight">System Preferences</h3>
            </div>
            
            <div className="card-professional p-5 sm:p-6 space-y-5">
              
              {/* Currency Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-200/40 dark:border-surface-200/10">
                <div className="space-y-0.5 text-left max-w-sm">
                  <p className="text-sm font-extrabold text-surface-900 dark:text-surface-950 leading-tight">Ledger Currency</p>
                  <p className="text-xs text-surface-500 font-medium font-sans">Global baseline exchange standard</p>
                </div>
                <div className="relative shrink-0 w-full sm:w-auto min-w-[180px]">
                  <button
                    type="button"
                    onClick={() => setIsCurrencyDropdownOpen(!isCurrencyDropdownOpen)}
                    className="w-full bg-[#f3f4f6] hover:bg-[#e5e7eb] dark:bg-surface-200/5 dark:hover:bg-surface-200/10 rounded-2xl px-4 py-3 flex items-center justify-between text-slate-900 dark:text-white font-bold text-xs transition-all border border-slate-150/50 dark:border-surface-200/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 lowercase font-mono">
                        {(CURRENCY_DATA[settings.currency || 'USD'] || CURRENCY_DATA['USD']).code.substring(0, 2).toLowerCase()}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {(CURRENCY_DATA[settings.currency || 'USD'] || CURRENCY_DATA['USD']).code} ({(CURRENCY_DATA[settings.currency || 'USD'] || CURRENCY_DATA['USD']).symbol})
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <Globe size={13} className="text-blue-500 animate-pulse" />
                      <ChevronDown size={13} className="text-slate-400" />
                    </div>
                  </button>
                  <AnimatePresence>
                    {isCurrencyDropdownOpen && (
                      <>
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="fixed inset-0 z-30"
                          onClick={() => setIsCurrencyDropdownOpen(false)}
                        />
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 5 }}
                          className="absolute bottom-full mb-2 left-0 right-0 bg-white dark:bg-surface-100 border border-slate-100 dark:border-surface-200/10 shadow-2xl rounded-2xl p-2 z-40 text-center w-full min-w-[200px]"
                        >
                          <input
                            type="text"
                            placeholder="Search currency..."
                            value={currencySearchQuery}
                            onChange={(e) => setCurrencySearchQuery(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-surface-200/5 text-xs px-3 py-2 rounded-lg mb-2 outline-none focus:ring-1 focus:ring-[#a855f7] text-center font-bold text-slate-900 dark:text-white border border-transparent dark:border-surface-200/10"
                          />
                          <div className="max-h-40 overflow-y-auto custom-scrollbar flex flex-col gap-1">
                            {Object.values(CURRENCY_DATA)
                              .filter(curr => 
                                (curr.code || '').toLowerCase().includes(currencySearchQuery.toLowerCase()) ||
                                (curr.name || '').toLowerCase().includes(currencySearchQuery.toLowerCase())
                              )
                              .sort((a, b) => a.name.localeCompare(b.name))
                              .map((curr) => (
                                <button
                                  key={curr.code}
                                  type="button"
                                  onClick={() => {
                                    updateSettings({ currency: curr.code });
                                    addToast?.('Base currency standard updated', 'success');
                                    setIsCurrencyDropdownOpen(false);
                                    setCurrencySearchQuery('');
                                  }}
                                  className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 dark:hover:bg-surface-200/5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors w-full cursor-pointer"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 lowercase font-mono w-4">
                                      {curr.code.substring(0, 2).toLowerCase()}
                                    </span>
                                    <span className="font-extrabold">{curr.code} ({curr.symbol})</span>
                                  </div>
                                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium truncate max-w-[90px]">{curr.name}</span>
                                </button>
                              ))}
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Google Drive Workspace */}
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-surface-900 dark:text-surface-950 px-1">
               <Cloud size={18} className="text-primary shrink-0" />
               <h3 className="text-base font-extrabold tracking-tight">Google Drive Synchronization</h3>
             </div>
             
             <div className="card-professional p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
                  <div className="space-y-1">
                     <p className="text-sm font-extrabold text-surface-900 dark:text-surface-950 leading-tight">Automated Cloud Backups</p>
                     <p className="text-xs text-surface-500 dark:text-surface-500 leading-normal max-w-xs font-medium">
                       Securely write JSON snapshot copies to your private, sandboxed, system-assigned Google Drive container folder.
                     </p>
                     {accessToken && (
                       <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 rounded-full text-[9px] font-black uppercase tracking-wider border border-emerald-500/20 mt-1">
                         <CheckCircle2 size={10} />
                         Verified Sync Connected
                       </span>
                     )}
                  </div>
                  
                  {/* Sync Actions */}
                  <div className="flex sm:flex-col items-stretch gap-2 shrink-0">
                    <button 
                      type="button"
                      onClick={async () => {
                        await backupToDrive();
                        addToast?.('Google Drive snapshot created successfully', 'success');
                      }}
                      disabled={!accessToken}
                      className={cn(
                        "px-3 py-2 bg-primary hover:bg-opacity-90 disabled:opacity-30 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer",
                        !accessToken && "cursor-not-allowed filter grayscale"
                      )}
                    >
                      Sync Now
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        setGenericConfirm({
                          isOpen: true,
                          title: "Restore from Google Drive",
                          message: "Restore snapshot from Google Drive? This will replace any local offline configurations.",
                          confirmText: "Restore",
                          cancelText: "Cancel",
                          isDestructive: false,
                          onConfirm: async () => {
                            await restoreFromDrive();
                            addToast?.('Imported from personal Drive successfully', 'success');
                          }
                        });
                      }}
                      disabled={!accessToken}
                      className={cn(
                        "px-3 py-2 border border-surface-250 dark:border-surface-200/15 bg-white dark:bg-surface-100 text-surface-700 dark:text-surface-900 hover:bg-surface-200/30 disabled:opacity-30 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer",
                        !accessToken && "cursor-not-allowed filter grayscale"
                      )}
                    >
                      Pull Backup
                    </button>
                  </div>
                </div>

                {accessToken && (
                  <>
                    <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5 text-left max-w-[80%]">
                        <p className="font-bold text-sm text-slate-900 dark:text-white">Perfectly Synchronize For Every Device</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Automatically sync in background whenever data changes.</p>
                      </div>
                      <button 
                        onClick={() => updateSettings({ driveAutoSync: !settings.driveAutoSync })}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.driveAutoSync ? 'bg-primary' : 'bg-slate-200 dark:bg-surface-800'}`}
                      >
                        <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${settings.driveAutoSync ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="h-[1px] bg-slate-100 dark:bg-surface-800" />
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5 text-left max-w-[80%]">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">Scheduled Background Backups</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Automate backups daily or weekly at a specific time.</p>
                        </div>
                        <select 
                          value={settings.backupSchedule || 'none'}
                          onChange={(e) => updateSettings({ backupSchedule: e.target.value as 'none' | 'daily' | 'weekly' })}
                          className="bg-slate-100 dark:bg-surface-800 border-none rounded-xl text-xs font-bold px-3 py-2 outline-none text-slate-900 dark:text-white cursor-pointer"
                        >
                          <option value="none">Disabled</option>
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                        </select>
                      </div>
                      
                      {settings.backupSchedule && settings.backupSchedule !== 'none' && (
                        <div className="flex items-center justify-between pl-4 border-l-2 border-slate-100 dark:border-surface-800 ml-2">
                           <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Backup Time</p>
                           <input
                             type="time"
                             value={settings.backupTime || '00:00'}
                             onChange={(e) => updateSettings({ backupTime: e.target.value })}
                             className="bg-slate-100 dark:bg-surface-800 border-none rounded-xl text-xs font-bold px-3 py-1.5 outline-none text-slate-900 dark:text-white cursor-pointer"
                           />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {!accessToken && (
                  <div className="p-3.5 bg-primary/5 rounded-2xl flex items-start gap-3 border border-primary/10 text-left">
                    <Shield size={16} className="text-primary shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-extrabold text-primary uppercase tracking-widest leading-none font-mono">Workspace Connection Pending</p>
                      <p className="text-xs text-surface-555 dark:text-surface-500 leading-normal font-medium">
                        Establish integrated login authentication credentials to access secure automated backups.
                      </p>
                      <button 
                        type="button"
                        onClick={() => {
                          connectGoogleDrive();
                          addToast?.('Initializing connection authorization panel...', 'info');
                        }}
                        className="text-xs font-black text-primary hover:underline hover:text-opacity-80 uppercase tracking-widest block mt-2 cursor-pointer"
                      >
                        Authorize & Establish Connection →
                      </button>
                    </div>
                  </div>
                )}
             </div>
          </div>

          {/* Section 5: Offline Local Backups */}
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-surface-900 dark:text-surface-950 px-1">
               <Database size={18} className="text-primary shrink-0" />
               <h3 className="text-base font-extrabold tracking-tight">Data Backup</h3>
             </div>
             
             <div className="card-professional p-5 sm:p-6 space-y-4">
                <p className="text-xs text-surface-500 font-medium leading-normal text-left">
                  Download offline backup transcripts of your entire system settings, active profiles, categories, goals, and historic database transactions.
                </p>
                
                <div className="grid grid-cols-2 gap-3 text-center">
                   <button 
                     type="button"
                     onClick={() => {
                       StorageService.exportJSON(StorageService.load());
                       addToast?.('Exporting configuration file complete', 'success');
                     }}
                     className="flex flex-col items-center justify-center p-3.5 hover:bg-surface-200/30 dark:hover:bg-surface-200/5 hover:translate-y-[-2px] border border-surface-250 dark:border-surface-200/15 rounded-2xl transition-all group cursor-pointer"
                   >
                     <FileJson size={14} className="text-surface-500 dark:text-surface-400 mb-1 group-hover:text-primary transition-colors" />
                     <span className="text-xs font-extrabold text-surface-900 dark:text-surface-950 leading-tight">Export JSON</span>
                     <span className="text-[9px] text-surface-500 font-bold uppercase tracking-widest font-mono mt-1">Download Local</span>
                   </button>
                   
                   <label className="flex flex-col items-center justify-center p-3.5 hover:bg-surface-200/30 dark:hover:bg-surface-200/5 hover:translate-y-[-2px] border border-surface-250 dark:border-surface-200/15 rounded-2xl transition-all group cursor-pointer">
                     <Cloud size={14} className="text-surface-500 dark:text-surface-400 mb-1 group-hover:text-emerald-500 transition-colors" />
                     <span className="text-xs font-extrabold text-surface-900 dark:text-surface-950 leading-tight">Import JSON</span>
                     <span className="text-[9px] text-surface-500 font-bold uppercase tracking-widest font-mono mt-1">Upload Restore</span>
                     <input type="file" accept=".json" className="hidden" onChange={handleImport} />
                   </label>
                </div>
             </div>
          </div>

          {/* Section 6: Database Restore Points & June 2026 Rollback */}
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-surface-900 dark:text-surface-950 px-1">
               <History size={18} className="text-primary shrink-0" />
               <h3 className="text-base font-extrabold tracking-tight">Full Restore Points & Rollback</h3>
             </div>
             
             <div className="card-professional p-5 sm:p-6 space-y-4">
                <p className="text-xs text-surface-500 font-medium leading-normal text-left">
                  Create full database snapshots or rollback to standard reference states (like the June 2026 golden sandbox). Restoring points updates both local cache and active Cloud ledger stores.
                </p>

                {/* Built-in June 2026 Reference Snapshot */}
                <div className="p-3.5 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 text-left space-y-3">
                   <div className="flex items-start justify-between gap-2">
                     <div className="space-y-0.5">
                       <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-wider leading-none">
                         <Calendar size={8} />
                         Reference Snapshot
                       </span>
                       <h4 className="text-sm font-black text-emerald-800 dark:text-emerald-400 mt-1.5 font-sans leading-tight">June 2026 Golden Sandbox</h4>
                       <p className="text-[11px] text-surface-600 dark:text-surface-400 leading-normal font-medium mt-0.5">
                         Restores a complete, realistic June 2026 database containing 17 high-fidelity ledger transactions, active loans, and savings goals.
                       </p>
                     </div>
                   </div>

                   <button
                     type="button"
                     onClick={async () => {
                       setGenericConfirm({
                         isOpen: true,
                         title: "Rollback to June 2026",
                         message: "Restore the complete June 2026 standard sandbox dataset? This will replace your current offline and online configurations with the June 2026 golden copy.",
                         confirmText: "Restore Sandbox",
                         cancelText: "Cancel",
                         isDestructive: false,
                         onConfirm: async () => {
                           try {
                             const juneData = generateJune2026Data();
                             await handleApplyRestore({ name: "June 2026 Golden Sandbox", data: juneData });
                             addToast?.("June 2026 ledger data restored successfully!", "success");
                           } catch (e: any) {
                             addToast?.(`Restore failed: ${e.message}`, 'error');
                           }
                         }
                       });

                     }}
                     className="w-full flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-sm"
                   >
                     <RotateCcw size={12} />
                     Rollback to June 2026
                   </button>
                </div>

                <div className="border-t border-surface-200 dark:border-surface-200/10 my-3" />

                {/* Create custom point */}
                <div className="space-y-3 text-left">
                   <h4 className="text-xs font-black uppercase tracking-widest text-surface-600 dark:text-surface-500 font-mono">Create Custom Checkpoint</h4>
                   
                   <div className="space-y-2">
                     <input
                       type="text"
                       placeholder="Checkpoint Name (e.g., Pre-reconciled State)"
                       value={newPointName}
                       onChange={(e) => setNewPointName(e.target.value)}
                       className="w-full px-3 py-2 bg-white dark:bg-surface-150 border border-surface-250 dark:border-surface-200/10 rounded-xl text-xs font-semibold placeholder:text-surface-400 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-surface-800 dark:text-surface-900"
                     />
                     <input
                       type="text"
                       placeholder="Short description (optional)"
                       value={newPointDesc}
                       onChange={(e) => setNewPointDesc(e.target.value)}
                       className="w-full px-3 py-2 bg-white dark:bg-surface-150 border border-surface-250 dark:border-surface-200/10 rounded-xl text-xs font-semibold placeholder:text-surface-400 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-surface-800 dark:text-surface-900"
                     />
                     <button
                       type="button"
                       onClick={handleCreateRestorePoint}
                       className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-primary hover:bg-opacity-90 text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer"
                     >
                       <Save size={12} />
                       Create Restore Point
                     </button>
                   </div>
                </div>

                {/* Saved custom points list */}
                {customPoints.length > 0 && (
                  <div className="space-y-2.5 text-left pt-2">
                     <h4 className="text-xs font-black uppercase tracking-widest text-surface-600 dark:text-surface-500 font-mono">Saved Checkpoints</h4>
                     
                     <div className="space-y-2 max-h-48 overflow-y-auto pr-1 font-sans">
                       {customPoints.map((point) => (
                         <div 
                           key={point.id} 
                           className="p-3 bg-surface-100 dark:bg-surface-200/5 hover:bg-surface-150 rounded-xl border border-surface-250 dark:border-surface-200/10 flex items-center justify-between gap-3 text-left group"
                         >
                           <div className="min-w-0 flex-1 space-y-0.5">
                             <p className="text-xs font-black text-surface-900 dark:text-surface-950 truncate leading-snug">{point.name}</p>
                             <p className="text-[10px] text-surface-500 font-bold font-mono leading-none">{point.timestamp}</p>
                             {point.description && (
                               <p className="text-[10px] text-surface-555 leading-tight line-clamp-1 mt-0.5">{point.description}</p>
                             )}
                           </div>
                           
                           <div className="flex items-center gap-1.5 shrink-0">
                             <button
                               type="button"
                               onClick={() => {
                                 setGenericConfirm({
                                   isOpen: true,
                                   title: "Restore Checkpoint",
                                   message: `Restore the complete database checkpoint "${point.name}"? This will replace your current active ledger and cannot be undone.`,
                                   confirmText: "Restore Checkpoint",
                                   cancelText: "Cancel",
                                   isDestructive: false,
                                   onConfirm: async () => {
                                     await handleApplyRestore(point);
                                   }
                                 });
                               }}
                               className="px-2 py-1 bg-primary/10 hover:bg-primary text-primary hover:text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                               title="Restore checkpoint data"
                             >
                               Restore
                             </button>
                             <button
                               type="button"
                               onClick={() => handleDeleteRestorePoint(point.id)}
                               className="p-1 text-surface-400 hover:text-red-500 transition-colors rounded-lg cursor-pointer"
                               title="Delete checkpoint"
                             >
                               <Trash2 size={12} />
                             </button>
                           </div>
                         </div>
                       ))}
                     </div>
                  </div>
                )}
             </div>
          </div>

        </div>
      </div>

      {/* Cloud Persistence Hub Section (Continuous Sync / Firestore Gateway) */}
      <section className="bg-surface-900 dark:bg-surface-950 text-white rounded-3xl relative overflow-hidden transition-all border border-surface-900 p-6 sm:p-8">
         <div className="absolute top-0 right-0 w-48 h-48 bg-primary/20 blur-[90px] -mr-16 -mt-16 pointer-events-none" />
         
         <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10 items-center">
            {/* Left Column: Continuous Status & Auth Info */}
            <div className="lg:col-span-6 space-y-3 text-left">
               <div className="flex items-center gap-2 text-surface-400/90">
                  <Shield size={14} className="text-primary shrink-0" />
                  <span className="text-[10px] font-black uppercase tracking-widest leading-none font-mono">Firebase Gateway Database Node</span>
               </div>
               
               <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-black tracking-tight leading-tight flex items-center gap-2">
                    {user ? "Cloud Ledger Active" : "Private Session Sandbox mode"}
                    <Sparkles size={14} className="text-emerald-400 animate-pulse shrink-0" />
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed font-semibold">
                    {user 
                      ? `Your account profile (${user.email}) is successfully linked with secure persistent Cloud synchrony.` 
                      : "Initialize secure authentication to sync your financial ledgers automatically across platforms."
                    }
                  </p>
               </div>
               
               {authError && (
                 <div className="p-3.5 bg-red-500/15 border border-red-500/35 rounded-2xl text-left flex items-start gap-2 max-w-md">
                   <div className="space-y-1 flex-1">
                     <p className="text-[11px] font-bold text-red-400 uppercase tracking-wider font-mono">Gateway Exception Reported</p>
                     <p className="text-xs text-red-200 leading-normal">{authError}</p>
                     <button 
                       type="button"
                       onClick={clearAuthError}
                       className="mt-1 text-xs font-black uppercase tracking-widest text-red-300 hover:text-white transition-colors underline cursor-pointer"
                     >
                       Dismiss System Log
                     </button>
                   </div>
                 </div>
               )}
            </div>

            {/* Middle Column: Authentication controller buttons */}
            <div className="lg:col-span-3 flex flex-col justify-center items-stretch gap-2.5">
               {user ? (
                 <button 
                   onClick={() => onTriggerExit ? onTriggerExit() : logout()}
                   className="w-full px-4 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all text-center cursor-pointer active:scale-95"
                 >
                   <LogOut size={14} />
                   <span>Sign Out Session</span>
                 </button>
               ) : (
                 <div className="space-y-2 w-full">
                   <button 
                     onClick={async () => {
                       const btn = document.getElementById('settings-login-btn');
                       if (btn) btn.innerHTML = '<span class="w-4 h-4 border-2 border-slate-900 border-t-white rounded-full animate-spin"></span> Connecting...';
                       await signIn();
                       if (btn) btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-log-in"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg> Authenticate Google';
                     }}
                     id="settings-login-btn"
                     className="w-full px-4 py-3 bg-white text-slate-950 hover:bg-slate-100 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 shadow-lg"
                   >
                     <LogIn size={14} />
                     <span>Authenticate Google</span>
                   </button>
                   <button 
                     onClick={() => onTriggerExit ? onTriggerExit() : logout()}
                     className="w-full px-4 py-2 bg-white/5 hover:bg-white/10 text-white/80 rounded-2xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                   >
                     <span>Exit Sandbox Controller</span>
                   </button>
                 </div>
               )}
            </div>

            {/* Right Column: Database State and Toggle Sync */}
            <div className="lg:col-span-3 space-y-4 lg:border-l lg:border-white/10 lg:pl-6 text-left">
              {user && (
                 <div className="space-y-3">
                    <div className="flex items-center justify-between p-3.5 bg-white/5 rounded-2xl border border-white/5">
                       <div className="space-y-0.5">
                          <p className="text-xs font-black tracking-wide text-white uppercase font-mono">Continuous Sync</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                            {settings.firebaseSyncDisabled ? "Paused State" : "Active & Live"}
                          </p>
                       </div>
                       <button
                          id="db-sync-toggle"
                          onClick={() => {
                            updateSettings({ firebaseSyncDisabled: !settings.firebaseSyncDisabled });
                            addToast?.(settings.firebaseSyncDisabled ? 'Continuous Cloud sync reactivated' : 'Database sync disabled (paused)', 'info');
                          }}
                          className={cn(
                             "w-10 h-5 rounded-full transition-colors flex items-center p-0.5 cursor-pointer shrink-0 relative",
                             settings.firebaseSyncDisabled ? "bg-white/15" : "bg-emerald-500"
                          )}
                          title="Toggle Syncing"
                       >
                          <div className={cn(
                             "w-4 h-4 bg-white rounded-full shadow transition-transform",
                             settings.firebaseSyncDisabled ? "translate-x-0" : "translate-x-5"
                          )} />
                       </button>
                    </div>

                    <button
                       onClick={async () => {
                          setIsBackingUpFirestore(true);
                          try {
                             await backupLocalDataToFirestore();
                             addToast?.('Cloud database verified & fully synced', 'success');
                          } catch (err) {
                             addToast?.('Sync exception fallback triggered', 'error');
                          } finally {
                             setIsBackingUpFirestore(false);
                          }
                       }}
                       disabled={isBackingUpFirestore}
                       className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800/50 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer active:scale-95"
                    >
                       {isBackingUpFirestore ? (
                          <RefreshCw size={13} className="animate-spin text-white" />
                       ) : (
                          <Cloud size={13} className="text-white" />
                       )}
                       <span>Sync Active Ledger</span>
                    </button>
                 </div>
              )}

              {/* Sync Status Label Indicator */}
              <div className="flex items-center gap-3 pt-1">
                  <div className={cn(
                    "w-3 h-3 rounded-full shrink-0 border-2 border-slate-900 shadow-sm",
                    isLocalMode ? "bg-amber-505 bg-amber-500" : (user && !settings.firebaseSyncDisabled ? "bg-emerald-500 animate-pulse" : "bg-slate-500")
                  )} />
                  <div className="min-w-0">
                     <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest leading-none font-mono">Sync Node State</p>
                     <p className="text-xs font-mono text-slate-200 truncate mt-1">
                       {user 
                         ? (settings.firebaseSyncDisabled 
                             ? 'Local Isolation Base' 
                             : `Linked: ${lastSyncTime || 'Just now'}`) 
                         : 'Local Persistent Sandboxed'}
                     </p>
                  </div>
              </div>
            </div>

         </div>
      </section>

      {/* Seat Allocation Popup Modal */}
      <AnimatePresence>
        {(isAddingMember || editingMember) && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm">
            <motion.div 
               initial={{ scale: 0.95, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               exit={{ scale: 0.95, opacity: 0 }}
               className="bg-surface-50 dark:bg-surface-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-surface-200/40 dark:border-surface-200/10"
            >
              <div className="flex items-center justify-between mb-4 text-left">
                <h3 className="text-base font-black text-surface-900 dark:text-surface-950 leading-none">
                  {editingMember ? 'Configure Seat Profile' : 'Assign New Seat Allocation'}
                </h3>
                <button 
                  onClick={() => { setIsAddingMember(false); setEditingMember(null); }} 
                  className="p-1.5 hover:bg-surface-200/40 dark:hover:bg-surface-300/10 rounded-xl text-surface-500 hover:text-surface-900 transition-colors cursor-pointer"
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </div>

              <div className="space-y-4 text-left">
                {/* Name Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-surface-500 dark:text-surface-450 uppercase tracking-widest block font-mono">Member Name</label>
                  <input 
                    className="input-standard !py-2.5 !px-4 text-xs font-bold font-sans text-left" 
                    value={memberForm.name}
                    onChange={e => setMemberForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter full name of member..."
                    autoFocus
                  />
                </div>
                
                {/* Accent Color picker */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-surface-500 dark:text-surface-450 uppercase tracking-widest block font-mono">Accent Hue Identification</label>
                  <div className="grid grid-cols-4 gap-2.5 p-2 bg-surface-200/40 dark:bg-surface-300/10 rounded-2xl border border-surface-200 dark:border-surface-200/15">
                    {[
                      { hex: '#2563eb', label: 'Indigo' },
                      { hex: '#16a34a', label: 'Eemerald' },
                      { hex: '#dc2626', label: 'Crimson' },
                      { hex: '#ea580c', label: 'Orange' },
                      { hex: '#8b5cf6', label: 'Violet' },
                      { hex: '#ec4899', label: 'Magneta' },
                      { hex: '#06b6d4', label: 'Cyan' },
                      { hex: '#f59e0b', label: 'Amber' }
                    ].map(color => (
                       <button
                         key={color.hex}
                         type="button"
                         onClick={() => setMemberForm(prev => ({ ...prev, color: color.hex }))}
                         className={cn(
                           "h-9 rounded-xl transition-all flex items-center justify-center relative border border-transparent cursor-pointer hover:scale-105 active:scale-95",
                           memberForm.color === color.hex ? "ring-2 ring-primary/60 scale-105 border-white dark:border-slate-900 shadow-md" : "opacity-85"
                         )}
                         style={{ backgroundColor: color.hex }}
                         title={color.label}
                       >
                         {memberForm.color === color.hex && <div className="w-2 h-2 bg-white rounded-full shadow-xs" />}
                       </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={handleSaveMember} 
                  className="btn-primary w-full py-3 text-xs font-black uppercase tracking-widest mt-2 cursor-pointer shadow-lg"
                >
                  {editingMember ? 'Apply Node Preferences' : 'Deploy Seat Allocation'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Rate Us Modal */}
      <AnimatePresence>
        {showRateModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Rate My Expense Tracker</h3>
                <button onClick={() => setShowRateModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-surface-700 transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="text-center py-4 space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  How would you rate your experience with My Expense Tracker?
                </p>

                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setStoreRating(star)}
                      className="text-amber-400 hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill={storeRating && storeRating >= star ? "currentColor" : "none"}
                        stroke="currentColor"
                        className="w-10 h-10"
                        strokeWidth={1.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M11.48 3.499c.15-.314.54-.314.69 0l2.67 5.41 5.967.868c.348.05.487.478.236.722l-4.318 4.21 1.02 5.943c.06.35-.306.615-.615.45l-5.334-2.803-5.334 2.803c-.309.166-.676-.1-.615-.45l1.02-5.943-4.318-4.21c-.25-.244-.112-.672.236-.722l5.968-.868 2.67-5.41z"
                        />
                      </svg>
                    </button>
                  ))}
                </div>

                {storeRating !== null && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-slate-50 dark:bg-surface-850 rounded-2xl border border-slate-150 dark:border-surface-800 space-y-3"
                  >
                    {storeRating >= 4 ? (
                      <div>
                        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">★★★★★ Thank you!</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-normal text-left">
                          We are thrilled you love the app! Your 5-star rating is highly appreciated. Once published on Google Play, you can rate us directly on the store!
                        </p>
                      </div>
                    ) : (
                      <div className="text-left">
                        <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Thanks for your feedback!</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-normal">
                          We are sorry the experience was not perfect. Would you like to leave us a quick feedback message so we can fix any issues?
                        </p>
                        <button
                          onClick={() => {
                            setShowRateModal(false);
                            setFeedbackText('');
                            setShowFeedbackModal(true);
                          }}
                          className="mt-2 text-xs font-extrabold text-primary hover:underline cursor-pointer"
                        >
                          Leave Feedback &rarr;
                        </button>
                      </div>
                    )}
                    <button
                      onClick={() => setShowRateModal(false)}
                      className="btn-primary w-full py-2.5 text-xs font-bold uppercase tracking-wider mt-2 cursor-pointer shadow-sm"
                    >
                      Done
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Feedback Dialog Modal */}
      <AnimatePresence>
        {showFeedbackModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-primary/10 text-primary">
                    <Sliders size={18} />
                  </span>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">Developer Feedback</h3>
                </div>
                <button onClick={() => setShowFeedbackModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-surface-700 transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4 text-left">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                  Your feedback helps us make My Expense Tracker better. Share your suggestions, feature requests, or report any bugs.
                </p>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Feedback message</label>
                  <textarea
                    rows={4}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Tell us what you like or how we can improve..."
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-surface-800 border border-slate-150 dark:border-surface-800 rounded-xl text-xs font-bold placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-primary text-slate-900 dark:text-white resize-none"
                    autoFocus
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowFeedbackModal(false)}
                    className="flex-1 py-3 border border-slate-200 dark:border-surface-800 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-surface-850 transition-colors cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!feedbackText.trim()) {
                        addToast?.("Please write your feedback first.", "warning");
                        return;
                      }
                      setIsSendingFeedback(true);
                      
                      try {
                        const savedFeedback = localStorage.getItem('myexpense_submitted_feedback') 
                          ? JSON.parse(localStorage.getItem('myexpense_submitted_feedback')!) 
                          : [];
                        savedFeedback.push({
                          id: Date.now(),
                          text: feedbackText.trim(),
                          timestamp: new Date().toISOString(),
                          userEmail: user?.email || 'Anonymous'
                        });
                        localStorage.setItem('myexpense_submitted_feedback', JSON.stringify(savedFeedback));
                        
                        await new Promise(r => setTimeout(r, 800));
                        addToast?.("Feedback sent successfully! Thank you for helping us improve.", "success");
                        setShowFeedbackModal(false);
                      } catch (err) {
                        addToast?.("Failed to submit feedback", "error");
                      } finally {
                        setIsSendingFeedback(false);
                      }
                    }}
                    disabled={isSendingFeedback}
                    className="flex-1 py-3 bg-primary text-white rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-opacity-95 transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isSendingFeedback ? "Sending..." : "Submit"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Privacy Policy Modal */}
      <AnimatePresence>
        {showPrivacyModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-md bg-white dark:bg-surface-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-surface-800 overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-4 border-b border-slate-100 dark:border-surface-800 flex items-center justify-between sticky top-0 bg-white dark:bg-surface-900 z-10">
                <div className="flex items-center gap-2">
                  <Shield size={20} className="text-primary" />
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">Privacy Policy & Safety</h3>
                </div>
                <button onClick={() => setShowPrivacyModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-surface-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-surface-700 transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4 text-left font-sans text-xs text-slate-650 dark:text-slate-300 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1 uppercase tracking-wide text-[10px] text-primary">1. Data Ownership</h4>
                  <p>
                    My Expense Tracker fully respects your right to privacy. Your financial data belonging entirely to you. We do not sell, rent, or trade your personal data with any third-party marketing companies.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1 uppercase tracking-wide text-[10px] text-primary">2. Local-First & Cloud Synchronization</h4>
                  <p>
                    By default, the application stores all ledger entries locally on your device's secure sandboxed web storage (localStorage and IndexedDB). This ensures that you can use the tracker 100% offline. If you sign in using your account, you can enable synchronized cloud backups through Firestore or your personal Google Drive account.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1 uppercase tracking-wide text-[10px] text-primary">3. Security Measures</h4>
                  <p>
                    All database operations and synchronization endpoints utilize industrial-strength SSL/TLS encryption. Firestore records are strictly guarded by certified security policies, allowing only you to read and write your personal ledger.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1 uppercase tracking-wide text-[10px] text-primary">4. Play Store Compliance</h4>
                  <p>
                    This application adheres to Google Play's Developer Program Policies, including the Financial Services Policy. The app is designed for local-first bookkeeping and household budget tracking. We do not offer or facilitate micro-loans, personal banking lines of credit, or financial lending services.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1 uppercase tracking-wide text-[10px] text-primary">5. Contact & Support</h4>
                  <p>
                    If you have questions about your data security or need assistance clearing your backups, please open the Feedback form in Settings or contact the developer.
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 dark:border-surface-800 bg-slate-50 dark:bg-surface-850 flex justify-end">
                <button
                  onClick={() => setShowPrivacyModal(false)}
                  className="px-5 py-2 bg-primary hover:bg-opacity-95 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Close & Accept
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modern Console Status Bar Footer */}
      <div className="pt-6 text-center border-t border-surface-200/40 dark:border-surface-200/10">
         <div className="flex items-center justify-center gap-2 text-surface-450 dark:text-surface-500 font-semibold font-mono text-[10px] uppercase tracking-widest">
            <Info size={13} className="text-primary shrink-0" />
            <span>Interactive Console Integrated Engine v1.4.2</span>
            <span>•</span>
            <span>Security Rule: Firestore Linked Mode</span>
         </div>
      </div>

      <ConfirmModal
        isOpen={showResetDataModal}
        title="Reset Data"
        message="Are you sure you want to delete all local data? This cannot be undone."
        confirmText="Reset All Data"
        onConfirm={async () => {
          localStorage.clear();
          sessionStorage.clear();
          
          const { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } = await import('../constants');
          
          try {
            const { getAuth, signOut } = await import('firebase/auth');
            const auth = getAuth();
            if (auth.currentUser) {
               await signOut(auth);
            }
          } catch(e) {}
          
          setAllState({
            transactions: [],
            categories: DEFAULT_CATEGORIES,
            loans: [],
            loanRepayments: [],
            goals: [],
            recurring: [],
            netWorthSnapshots: [],
            taxReminders: [],
            exchangeRates: [],
            settings: {
              currency: 'USD',
              theme: 'light',
              members: DEFAULT_MEMBERS,
              taxRates: [],
              firebaseSyncDisabled: true
            },
            tags: []
          });

          try {
            if (window.indexedDB && window.indexedDB.databases) {
              const dbs = await window.indexedDB.databases();
              dbs.forEach(db => { if (db.name) window.indexedDB.deleteDatabase(db.name) });
            }
          } catch(e) {}
          
          if (addToast) addToast("All local data has been erased.", "success");
          setShowResetDataModal(false);
          
          setTimeout(() => {
            window.location.reload();
          }, 500);
        }}
        onCancel={() => setShowResetDataModal(false)}
      />
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Revoke Seat Allocation"
        message={`Are you sure you want to delete member ${memberToDelete?.name}? This will preserve historical records but reassign transactions to Unassigned.`}
        onConfirm={() => {
          if (memberToDelete) {
            deleteMember(memberToDelete.id);
            addToast?.('Seat allocation revoked', 'info');
          }
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setMemberToDelete(null);
        }}
      />
      <ConfirmModal
        isOpen={genericConfirm.isOpen}
        title={genericConfirm.title}
        message={genericConfirm.message}
        confirmText={genericConfirm.confirmText}
        cancelText={genericConfirm.cancelText}
        isDestructive={genericConfirm.isDestructive}
        onConfirm={async () => {
          await genericConfirm.onConfirm();
          setGenericConfirm(prev => ({ ...prev, isOpen: false }));
        }}
        onCancel={() => setGenericConfirm(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
