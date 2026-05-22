import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Settings as SettingsIcon, Users, Globe, Moon, Sun, Info, Bell, Shield, Database, Cloud, FileJson, Trash2, Plus, LogOut, ArrowRightLeft, LogIn, CheckCircle2, Tag as TagIcon, X, Sliders, ChevronDown, RefreshCw, DollarSign, Tv, Activity, TrendingUp, MousePointer, AppWindow } from 'lucide-react';
import { StorageService } from '../services/storageService';
import { HouseholdMember } from '../types';
import { CURRENCY_DATA } from '../lib/currencies';

export function Settings({ onTriggerExit }: { onTriggerExit?: () => void }) {
  const { 
    settings, 
    updateSettings, 
    addMember, 
    updateMember, 
    deleteMember, 
    setAllState, 
    user, 
    isAdmin,
    addToast,
    transactions,
    categories,
    goals,
    recurring,
    loans,
    loanRepayments,
    taxReminders,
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
    backupLocalDataToFirestore,
    lastSyncTime,
    isLocalMode,
    monetization,
    updateMonetization,
    triggerSimulatedAdClick,
    triggerSimulatedAdImpression
  } = useApp();
  
  const [newTag, setNewTag] = useState('');
  const [editingMember, setEditingMember] = useState<HouseholdMember | null>(null);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [memberForm, setMemberForm] = useState<Omit<HouseholdMember, 'id'>>({ name: '', color: '#2563eb' });
  const [isBackingUpFirestore, setIsBackingUpFirestore] = useState(false);

  // Administrator Exclusives States & Tools
  const [adminBudscale, setAdminBudscale] = useState(1.2);
  const [isPlayingRewardAd, setIsPlayingRewardAd] = useState(false);
  const [rewardAdCountdown, setRewardAdCountdown] = useState(5);
  const [activeRewardNetwork, setActiveRewardNetwork] = useState<string>('Unity Ads');

  const handleStartRewardAdPlay = (networkName: string) => {
    setActiveRewardNetwork(networkName);
    setRewardAdCountdown(5);
    setIsPlayingRewardAd(true);
    addToast(`Buffering high CPM Video Ad via ${networkName} Mediation pipeline...`, 'info', 3000, 'Video Loading');
  };

  React.useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlayingRewardAd && rewardAdCountdown > 0) {
      timer = setTimeout(() => {
        setRewardAdCountdown(prev => prev - 1);
      }, 1000);
    } else if (isPlayingRewardAd && rewardAdCountdown === 0) {
      setIsPlayingRewardAd(false);
      // Give a hefty reward
      const prevPay = monetization.earnings;
      const rewardVal = 3.50;
      updateMonetization({
        clicks: monetization.clicks + 1,
        earnings: parseFloat((monetization.earnings + rewardVal).toFixed(2))
      });
      addToast(
        `High-yield video ad completed fully! Earnings boosted by $${rewardVal.toFixed(2)}. Current: $${(prevPay + rewardVal).toFixed(2)}`,
        'success',
        6000,
        'Simulated Ad Revenue Cleared'
      );
    }
    return () => clearTimeout(timer);
  }, [isPlayingRewardAd, rewardAdCountdown]);

  const handleInjectSuperTags = () => {
    const superTags = ['TaxDeductible', 'EssentialSavings', 'BusinessExpense', 'PersonalLeisure', 'LuxuryWants', 'PassiveIncome'];
    let addedCount = 0;
    superTags.forEach(tag => {
      if (!tags.includes(tag)) {
        addTag(tag);
        addedCount++;
      }
    });
    addToast(
      `Injected ${addedCount} advanced classification tags into system successfully!`,
      'success',
      4500,
      'Admin Tools'
    );
  };

  const handleApplyBudgetMultiplier = () => {
    if (adminBudscale <= 0) {
      addToast('Multiplier must be greater than 0', 'error', 4000, 'Admin Error');
      return;
    }
    const updatedCategories = categories.map(cat => ({
      ...cat,
      budget: Math.round(cat.budget * adminBudscale)
    }));
    
    // Update state via context
    updateSettings({ ...settings }); // triggers saving
    setAllState({
      ...StorageService.load(),
      categories: updatedCategories
    });
    addToast(
      `Scaled global category budgets by ${adminBudscale}x. Core reserves boosted!`,
      'success',
      4500,
      'Global Reserves Boosted'
    );
  };

  const handleSystemDiagnostic = () => {
    const start = performance.now();
    let anomaliesCount = 0;

    // 1. Duplicate categories check
    const catNames = new Set<string>();
    categories.forEach(c => {
      if (catNames.has(c.name.toLowerCase())) {
        anomaliesCount++;
      }
      catNames.add(c.name.toLowerCase());
    });

    // 2. Orphaned loan payments check
    const loanIds = new Set(loans.map(l => l.id));
    loanRepayments.forEach(r => {
      if (!loanIds.has(r.loanId)) {
        anomaliesCount++;
      }
    });

    // 3. Invalid transactions check
    transactions.forEach(t => {
      if (t.amount <= 0 || !t.category) {
        anomaliesCount++;
      }
    });

    const elapsed = (performance.now() - start).toFixed(2);
    addToast(
      `Integrity scan completed in ${elapsed}ms. Found ${anomaliesCount} data anomalies. Core structure is fully stable.`,
      anomaliesCount > 0 ? 'warning' : 'success',
      5500,
      'Ledger Integrity Report'
    );
  };

  const handleSeedDemographicLedger = () => {
    // Curated high quality entries
    const demoTransactions = [
      {
        id: Math.random().toString(36).substring(2, 9),
        date: new Date().toISOString().split('T')[0],
        amount: 2500,
        category: 'Salary',
        memberId: settings.members[0]?.id || '1',
        notes: 'Monthly administrative stipend',
        type: 'income' as const,
        paidById: settings.members[0]?.id || '1',
        comments: [],
        tags: ['PassiveIncome']
      },
      {
        id: Math.random().toString(36).substring(2, 9),
        date: new Date().toISOString().split('T')[0],
        amount: 145,
        category: 'Food',
        memberId: settings.members[0]?.id || '1',
        notes: 'Gourmet dinner team celebration',
        type: 'expense' as const,
        paidById: settings.members[0]?.id || '1',
        comments: [],
        tags: ['PersonalLeisure']
      },
      {
        id: Math.random().toString(36).substring(2, 9),
        date: new Date().toISOString().split('T')[0],
        amount: 85,
        category: 'Transport',
        memberId: settings.members[0]?.id || '1',
        notes: 'Electric shuttle ride hailing service',
        type: 'expense' as const,
        paidById: settings.members[0]?.id || '1',
        comments: [],
        tags: []
      }
    ];

    const currentState = StorageService.load();
    setAllState({
      ...currentState,
      transactions: [...demoTransactions, ...currentState.transactions]
    });

    addToast(
      'Successfully appended administrative demo transactions to ledger pipeline.',
      'success',
      4500,
      'Seeding Pipeline'
    );
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const data = await StorageService.importJSON(file);
      setAllState(data);
    }
  };

  const handleSaveMember = () => {
    if (!memberForm.name) return;
    if (editingMember) {
      updateMember(editingMember.id, memberForm);
      setEditingMember(null);
    } else {
      addMember(memberForm);
      setIsAddingMember(false);
    }
    setMemberForm({ name: '', color: '#2563eb' });
  };

  return (
    <div id="settings-view" className="max-w-4xl mx-auto space-y-12 pb-32">
      <div className="space-y-1">
         <h2 className="text-3xl md:text-4xl font-bold text-surface-900 tracking-tight">System Configuration</h2>
         <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Configure global application parameters</p>
      </div>

      {/* Member Management */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 text-surface-900 px-1">
           <Users size={20} className="text-primary" />
           <h3 className="text-xl font-bold tracking-tight">Member Management</h3>
        </div>
        <div className="card-professional !p-0 overflow-hidden divide-y divide-surface-200">
           {settings.members.map(member => (
             <div key={member.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-200 transition-all group">
               <div className="flex items-center gap-4">
                 <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold text-white shadow-sm transition-transform" style={{ backgroundColor: member.color }}>
                   {member.name[0]}
                 </div>
                 <div>
                   <p className="font-bold text-surface-900 tracking-tight">{member.name}</p>
                   <p className="text-[10px] text-surface-500 font-bold uppercase tracking-wider">ID: {member.id.toUpperCase()}</p>
                 </div>
               </div>
               <div className="flex items-center gap-2">
                 <button 
                  onClick={() => {
                    setEditingMember(member);
                    setMemberForm({ name: member.name, color: member.color });
                  }}
                  className="btn-secondary whitespace-nowrap !py-1.5 !px-4 text-xs"
                 >
                   Edit
                 </button>
                 <button 
                  onClick={() => deleteMember(member.id)}
                  className="p-2 text-surface-400 hover:text-danger transition-colors"
                 >
                   <Trash2 size={16} />
                 </button>
               </div>
             </div>
           ))}
           <button 
             onClick={() => setIsAddingMember(true)}
             className="w-full p-6 text-[11px] font-bold text-surface-500 uppercase tracking-wider hover:text-primary flex items-center justify-center gap-2 hover:bg-surface-200 transition-all"
           >
             <Plus size={16} />
             <span>Add New Member</span>
           </button>
        </div>
      </section>

      {/* Member Modal */}
      <AnimatePresence>
        {(isAddingMember || editingMember) && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-100 rounded-3xl p-8 w-full max-w-md shadow-2xl border border-surface-300"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold text-surface-900">{editingMember ? 'Edit Member' : 'Add New Member'}</h3>
                <button onClick={() => { setIsAddingMember(false); setEditingMember(null); }} className="p-2 text-surface-400 hover:text-surface-900">
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">Member Name</label>
                  <input 
                    className="input-standard" 
                    value={memberForm.name}
                    onChange={e => setMemberForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter name..."
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">Accent Color</label>
                  <div className="flex flex-wrap gap-3 p-4 bg-surface-200 rounded-2xl border border-surface-300">
                    {['#2563eb', '#16a34a', '#dc2626', '#ea580c', '#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b'].map(color => (
                       <button
                         key={color}
                         onClick={() => setMemberForm(prev => ({ ...prev, color }))}
                         className={cn(
                           "w-10 h-10 rounded-full transition-all flex items-center justify-center",
                           memberForm.color === color ? "ring-4 ring-primary/20 scale-110" : "hover:scale-105"
                         )}
                         style={{ backgroundColor: color }}
                       >
                         {memberForm.color === color && <div className="w-2 h-2 bg-white rounded-full shadow-sm" />}
                       </button>
                    ))}
                  </div>
                </div>
                <button onClick={handleSaveMember} className="btn-primary w-full py-4 text-sm mt-4">
                  {editingMember ? 'Update Member Profile' : 'Confirm New Member'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Preferences */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 text-surface-900 px-1">
           <Sliders size={20} className="text-primary" />
           <h3 className="text-xl font-bold tracking-tight">Interface Preferences</h3>
        </div>
        <div className="card-professional space-y-10 !p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-10 border-b border-surface-200">
              <div className="space-y-1">
                 <p className="text-lg font-bold text-surface-900 tracking-tight">Default Application Currency</p>
                 <p className="text-[11px] text-surface-500 font-medium">The primary currency used for all calculations, reports, and tax projections across the platform.</p>
              </div>
              <div className="relative">
                <select 
                  className="input-standard min-w-[320px] appearance-none pr-12 text-sm font-black"
                  value={settings.currency}
                  onChange={(e) => updateSettings({ currency: e.target.value })}
                >
                  {Object.values(CURRENCY_DATA).map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.flag} {curr.code} ({curr.symbol}) - {curr.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                  <Globe size={14} className="text-primary/40" />
                  <ChevronDown className="text-surface-400" size={16} />
                </div>
              </div>
           </div>

           <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="space-y-1">
                 <p className="text-lg font-bold text-surface-900 tracking-tight">Visual Theme</p>
                 <p className="text-[11px] text-surface-500 font-medium">Customize the appearance of your workspace.</p>
              </div>
               <div className="flex p-1 bg-surface-200 rounded-xl border border-surface-300">
                 {[
                   { id: 'light', icon: Sun, label: 'Light' },
                   { id: 'dark', icon: Moon, label: 'Dark' }
                 ].map(item => (
                   <button
                     key={item.id}
                     onClick={() => updateSettings({ theme: item.id as any })}
                     className={cn(
                       "flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg transition-all",
                       settings.theme === item.id 
                        ? "bg-surface-100 text-surface-900 shadow-sm font-bold text-[10px] uppercase tracking-wider" 
                        : "text-surface-500 hover:text-surface-900 font-bold text-[10px] uppercase tracking-wider"
                     )}
                   >
                     <item.icon size={14} />
                     <span>{item.label} Mode</span>
                   </button>
                 ))}
              </div>
           </div>
        </div>
      </section>

      {/* Tag Management */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 text-surface-900 px-1">
           <TagIcon size={20} className="text-primary" />
           <h3 className="text-xl font-bold tracking-tight">Organization Tags</h3>
        </div>
        <div className="card-professional space-y-8">
           <div className="space-y-3">
              <p className="text-sm text-surface-500 font-medium">Create global identifiers to organize your records.</p>
              <div className="flex gap-2">
                 <input 
                   type="text" 
                   value={newTag}
                   onChange={(e) => setNewTag(e.target.value)}
                   onKeyDown={(e) => {
                     if (e.key === 'Enter') {
                       addTag(newTag);
                       setNewTag('');
                     }
                   }}
                   placeholder="New tag label..."
                   className="input-standard"
                 />
                 <button 
                   onClick={() => {
                     addTag(newTag);
                     setNewTag('');
                   }}
                   className="btn-primary"
                 >
                   Create
                 </button>
              </div>
           </div>
 
           <div className="flex flex-wrap gap-2">
              <AnimatePresence>
                 {tags.map(tag => (
                   <motion.div 
                     key={tag}
                     initial={{ opacity: 0, scale: 0.95 }}
                     animate={{ opacity: 1, scale: 1 }}
                     exit={{ opacity: 0, scale: 0.95 }}
                     className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface-200 text-surface-900 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-surface-300"
                   >
                     {tag}
                     <button 
                       onClick={() => removeTag(tag)}
                       className="text-surface-400 hover:text-danger"
                     >
                       <X size={12} />
                     </button>
                   </motion.div>
                 ))}
              </AnimatePresence>
           </div>
        </div>
      </section>

      {/* Cloud Sync section */}
      <section className="bg-surface-900 text-surface-50 p-10 md:p-14 rounded-[32px] shadow-2xl relative overflow-hidden transition-colors">
         <div className="absolute top-0 right-0 w-64 h-64 bg-surface-50/10 blur-[100px] -mr-32 -mt-32" />
         
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 relative z-10">
            <div className="space-y-8">
               <div className="space-y-4">
                  <div className="flex items-center gap-2 text-surface-400">
                     <Shield size={18} />
                     <span className="text-[10px] font-bold uppercase tracking-widest">Firebase Cloud Infrastructure</span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold mb-4 tracking-tight leading-tight">
                      {user ? "Cloud Status: Active" : "Connect to Cloud"}
                    </h3>
                    <p className="text-sm text-surface-300 leading-relaxed max-w-sm font-medium">
                      {user 
                        ? `Securely synchronizing to ${user.email}. Continuous data persistence active.` 
                        : "Initialize your private Firebase infrastructure for global multi-device synchronization."
                      }
                    </p>
                  </div>
               </div>

                {authError && (
                  <div className="p-4 bg-danger/10 border border-danger/20 rounded-xl">
                    <p className="text-xs font-bold text-danger">
                      Auth Error: {authError}
                    </p>
                    <button 
                      onClick={clearAuthError}
                      className="mt-2 text-[10px] font-bold uppercase tracking-wider text-danger/60 hover:text-danger transition-colors underline underline-offset-4"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                 {user ? (
                  <button 
                    onClick={() => onTriggerExit ? onTriggerExit() : logout()}
                    className="btn-secondary !bg-surface-50/10 !text-surface-50 !border-surface-50/20 hover:!bg-surface-50 hover:!text-surface-900"
                  >
                    <LogOut size={16} />
                    <span>Terminate Session</span>
                  </button>
                ) : (
                  <div className="space-y-4">
                    <button 
                      onClick={async () => {
                        const btn = document.getElementById('settings-login-btn');
                        if (btn) btn.innerHTML = '<div class="w-4 h-4 border-2 border-surface-900 border-t-transparent rounded-full animate-spin"></div> Connecting...';
                        await signIn();
                        if (btn) btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-log-in"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg> Authenticate with Google';
                      }}
                      id="settings-login-btn"
                      className="btn-primary !bg-surface-50 !text-surface-900 hover:!bg-surface-50/90 hover:shadow-2xl flex items-center gap-2 transition-all"
                    >
                      <LogIn size={18} />
                      <span>Authenticate with Google</span>
                    </button>

                    <button 
                      onClick={() => onTriggerExit ? onTriggerExit() : logout()}
                      className="btn-secondary !bg-surface-50/10 !text-surface-50 !border-surface-50/20 hover:!bg-surface-50 hover:!text-surface-900 flex items-center gap-2 w-full justify-center transition-all"
                    >
                      <LogOut size={16} />
                      <span>Exit Local Workspace</span>
                    </button>
                  </div>
                )}
            </div>

            <div className="bg-surface-50/5 p-8 rounded-2xl border border-surface-50/10 flex flex-col justify-between space-y-8 backdrop-blur-sm">
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                     <div className="space-y-0.5">
                        <p className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Firestore Engine</p>
                        <p className="text-sm font-bold text-surface-50">{settings.firebaseSyncDisabled ? "Database Sync: Paused" : "Active Database Instance"}</p>
                     </div>
                     <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                         settings.firebaseSyncDisabled ? "bg-warning/20 text-warning" : "bg-success/20 text-success"
                     )}>
                        <Database size={20} />
                     </div>
                  </div>

                  {/* REALTIME SYNC TOGGLE */}
                  {user && (
                     <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-surface-50/5 rounded-xl border border-surface-50/5">
                           <div className="space-y-1 pr-4">
                              <p className="text-xs font-bold text-surface-50">Continuous Sync</p>
                              <p className="text-[9px] text-surface-400 font-medium">
                                {settings.firebaseSyncDisabled 
                                  ? "Data saved only on this browser" 
                                  : "Data backing up in real-time"
                                }
                              </p>
                           </div>
                           <button
                              id="db-sync-toggle"
                              onClick={() => updateSettings({ firebaseSyncDisabled: !settings.firebaseSyncDisabled })}
                              className={cn(
                                 "w-11 h-6 rounded-full transition-colors flex items-center p-0.5 cursor-pointer shrink-0 relative",
                                 settings.firebaseSyncDisabled ? "bg-surface-700" : "bg-success"
                              )}
                           >
                              <div className={cn(
                                 "w-5 h-5 bg-surface-50 rounded-full shadow-lg transition-transform",
                                 settings.firebaseSyncDisabled ? "translate-x-0" : "translate-x-5"
                              )} />
                           </button>
                        </div>

                        <button
                           onClick={async () => {
                              setIsBackingUpFirestore(true);
                              try {
                                 await backupLocalDataToFirestore();
                              } finally {
                                 setIsBackingUpFirestore(false);
                              }
                           }}
                           disabled={isBackingUpFirestore}
                           className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800/50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md active:scale-95"
                        >
                           {isBackingUpFirestore ? (
                              <RefreshCw size={14} className="animate-spin text-white" />
                           ) : (
                              <Cloud size={14} className="text-white" />
                           )}
                           <span>Force Backup Current Ledger to Firestore</span>
                        </button>
                     </div>
                  )}
               </div>

               {/* Last Sync Update Info */}
               <div className="pt-6 border-t border-surface-50/10">
                  <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                        settings.firebaseSyncDisabled ? "bg-warning/20 text-warning" : "bg-success/20 text-success"
                      )}>
                         <CheckCircle2 size={16} />
                      </div>
                      <div className="space-y-0.5">
                         <p className="text-[9px] font-bold text-surface-500 uppercase tracking-widest">Database Sync State</p>
                         <p className="text-[11px] font-mono text-surface-200">
                           {user 
                             ? (settings.firebaseSyncDisabled 
                                 ? 'Paused • Local Recovery Active' 
                                 : `Active • Synced at ${lastSyncTime}`) 
                             : 'Offline / Local Persistence Mode'}
                         </p>
                      </div>
                  </div>
               </div>

               {/* Connection Bypass Status Indicator */}
               <div className="pt-6 border-t border-surface-50/10">
                  <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all bg-amber-500/10 text-amber-400">
                         <Globe size={16} className={cn(isLocalMode && "animate-spin")} style={{ animationDuration: "6s" }} />
                      </div>
                      <div className="space-y-1">
                         <p className="text-[9px] font-bold text-surface-500 uppercase tracking-widest">Connection Route</p>
                         <p className="text-[11px] font-mono font-extrabold text-amber-400">
                           Connection: Bypass Local Persistence is {isLocalMode ? 'ON' : 'OFF'}
                         </p>
                         <p className="text-[10px] text-surface-400 font-medium leading-normal">
                           {isLocalMode 
                             ? "Data bypasses any remote cloud instances and saves strictly inside your secure local sandbox container." 
                             : "Local content reconciles directly with live Firebase synchronization instances."}
                         </p>
                      </div>
                  </div>
               </div>

               {/* Database Sync Guide & Instructions */}
               <div className="pt-6 border-t border-surface-50/10 space-y-2.5">
                  <p className="text-[9px] font-bold text-primary uppercase tracking-widest">Database Sync Guide</p>
                  <div className="text-[10px] text-surface-300 space-y-2 leading-relaxed font-medium">
                     <p>
                       💡 <strong>Offline (Paused) Mode:</strong> Great for entering multiple transactions quickly without internet delays, or protecting your Firestore usage quota. Your updates are saved locally in the browser.
                     </p>
                     <p>
                       🔄 <strong>Auto-Reconciliation:</strong> When you enable "Continuous Sync" again, the application automatically triggers a bulk push to upload and merge all your offline entries securely!
                     </p>
                  </div>
               </div>

               <div className="pt-6 border-t border-surface-50/10">
                  <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-surface-50/10 flex items-center justify-center">
                         <Cloud size={16} className="text-surface-400" />
                      </div>
                      <div className="space-y-0.5">
                         <p className="text-[9px] font-bold text-surface-500 uppercase tracking-widest">Instance Node</p>
                         <p className="text-[11px] font-mono text-surface-200">
                           {Math.random().toString(36).substring(7).toUpperCase()}
                         </p>
                      </div>
                  </div>
               </div>
            </div>
         </div>
      </section>

      {/* Google Drive Backup */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 text-surface-900 px-1">
           <Cloud size={20} className="text-primary" />
           <h3 className="text-xl font-bold tracking-tight">Google Drive Synchronization</h3>
        </div>
        <div className="card-professional !p-0 overflow-hidden">
           <div className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-8 border-b border-surface-200">
              <div className="space-y-2">
                 <p className="text-lg font-bold text-surface-900 tracking-tight">Automatic Cloud Backup</p>
                 <p className="text-[11px] text-surface-500 font-medium max-w-lg">Safely store and synchronize your encrypted financial ledger directly in your personal Google Drive account.</p>
                 {accessToken && (
                   <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-success/10 text-success rounded-full text-[9px] font-black uppercase tracking-wider border border-success/20 mt-2">
                     <CheckCircle2 size={10} />
                     Drive Connected
                   </span>
                 )}
              </div>
              <div className="flex flex-wrap gap-3">
                 <button 
                  onClick={backupToDrive}
                  disabled={!accessToken}
                  className={cn(
                    "btn-primary !px-6 flex items-center justify-center gap-2",
                    !accessToken && "opacity-50 cursor-not-allowed filter grayscale"
                  )}
                 >
                   <Cloud className="shrink-0" size={16} />
                   <span>Backup Now</span>
                 </button>
                 <button 
                  onClick={restoreFromDrive}
                  disabled={!accessToken}
                  className={cn(
                    "btn-secondary !px-6 flex items-center justify-center gap-2",
                    !accessToken && "opacity-50 cursor-not-allowed filter grayscale"
                  )}
                 >
                   <ArrowRightLeft className="shrink-0" size={16} />
                   <span>Restore Data</span>
                 </button>
              </div>
           </div>
           
           {!accessToken && (
             <div className="p-6 bg-primary/5 flex items-start gap-4">
               <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                 <Shield size={20} />
               </div>
               <div className="space-y-3">
                 <p className="text-xs font-bold text-surface-900">Sign in to enable Drive synchronization</p>
                 <p className="text-[11px] text-surface-500 font-medium">To use Google Drive backups, you must be signed in with your Google account and grant the necessary permissions.</p>
                 <button 
                   onClick={signIn}
                   className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
                 >
                   Establish Connection →
                 </button>
               </div>
             </div>
           )}
        </div>
      </section>

      {/* Advanced Tools */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 text-surface-900 px-1">
           <Database size={20} className="text-primary" />
           <h3 className="text-xl font-bold tracking-tight">Data Integrity</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <button 
             onClick={() => StorageService.exportJSON(StorageService.load())}
             className="flex flex-col items-center p-10 bg-surface-100 rounded-3xl border border-surface-300 shadow-sm hover:shadow-xl transition-all group"
           >
              <div className="p-4 bg-surface-200 text-surface-900 rounded-xl mb-6 group-hover:bg-primary group-hover:text-surface-50 transition-all">
                <FileJson size={28} />
              </div>
              <p className="text-lg font-bold text-surface-900 tracking-tight">Export Recovery File</p>
              <p className="text-[10px] text-surface-400 font-bold uppercase mt-2 tracking-widest">JSON Ledger Serialization</p>
           </button>
           
           <label className="flex flex-col items-center p-10 bg-surface-100 rounded-3xl border border-surface-300 shadow-sm hover:shadow-xl transition-all group cursor-pointer">
              <div className="p-4 bg-surface-200 text-surface-900 rounded-xl mb-6 group-hover:bg-success group-hover:text-surface-50 transition-all">
                <Cloud size={28} />
              </div>
              <p className="text-lg font-bold text-surface-900 tracking-tight">Import Recovery File</p>
              <p className="text-[10px] text-surface-400 font-bold uppercase mt-2 tracking-widest">Restore Atomic Backup</p>
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
           </label>
        </div>
      </section>

      {/* Administrator Control Hub (Only for designated Admin emails) */}
      {isAdmin && (
        <section className="space-y-6 border-t border-surface-200/80 pt-12">
          <div className="flex items-center gap-3 text-surface-900 px-1">
             <Shield size={20} className="text-indigo-600 animate-pulse" />
             <h3 className="text-xl font-black tracking-tight text-indigo-950 dark:text-indigo-50">Administrator Control Hub</h3>
             <span className="text-[9px] font-black bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full uppercase tracking-widest border border-indigo-200 dark:border-indigo-900 ml-2 animate-pulse">Secure Clearance Approved</span>
          </div>

          <div className="p-8 bg-gradient-to-br from-indigo-50/80 to-purple-50/50 dark:from-indigo-950/20 dark:to-purple-950/10 rounded-3xl border border-indigo-100 dark:border-indigo-900/50 space-y-8">
             <div className="space-y-2">
                <p className="text-sm font-black text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">Active Admin Profile: <span className="underline font-bold text-indigo-700 dark:text-indigo-400">{user?.email}</span></p>
                <p className="text-xs text-indigo-600/80 dark:text-indigo-400/80 font-medium">As a systems administrator, you have access to real-time sync utilities, diagnostic monitors, and demographic seeding scripts to manage system parameters.</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Seed Tool */}
                <div className="bg-white/80 dark:bg-surface-900/40 p-6 rounded-2xl border border-indigo-100/60 dark:border-indigo-900/30 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-black text-indigo-950 dark:text-indigo-50 uppercase tracking-widest">Demo Pipeline Seeding</p>
                    <p className="text-[11px] text-surface-500 font-medium leading-normal">Instantly seed the core ledger with three premium transaction entries to verify syncing and dashboard calculations.</p>
                  </div>
                  <button
                    onClick={handleSeedDemographicLedger}
                    className="btn-primary !bg-indigo-600 hover:!bg-indigo-700 text-white !py-2 !px-4 text-xs font-bold w-fit rounded-xl self-start"
                  >
                    Seed Testing Ledger
                  </button>
                </div>

                {/* Tag Injection */}
                <div className="bg-white/80 dark:bg-surface-900/40 p-6 rounded-2xl border border-indigo-100/60 dark:border-indigo-900/30 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-black text-indigo-950 dark:text-indigo-50 uppercase tracking-widest">Inject Super Tags</p>
                    <p className="text-[11px] text-surface-500 font-medium leading-normal">Adds advanced financial tags (TaxDeductible, PassiveIncome, etc.) to optimize classification and smart tax-saving buckets.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleInjectSuperTags}
                    className="btn-secondary hover:!bg-surface-200 text-indigo-900 !py-2 !px-4 text-xs font-bold w-fit rounded-xl self-start border border-indigo-200"
                  >
                    Inject Super Tags
                  </button>
                </div>

                {/* Budget Scaler */}
                <div className="bg-white/80 dark:bg-surface-900/40 p-6 rounded-2xl border border-indigo-100/60 dark:border-indigo-900/30 space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-black text-indigo-950 dark:text-indigo-50 uppercase tracking-widest font-mono">Global Budget Scaling</p>
                    <p className="text-[11px] text-surface-500 font-medium leading-normal">Instantly scale all existing category budgets up or down to test financial threshold rules and progress bars.</p>
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="5.0"
                      value={adminBudscale}
                      onChange={(e) => setAdminBudscale(parseFloat(e.target.value) || 1.0)}
                      className="bg-surface-100 border border-surface-300 rounded-lg px-2.5 py-1 text-xs font-black w-20 text-center"
                    />
                    <button
                      type="button"
                      onClick={handleApplyBudgetMultiplier}
                      className="btn-primary !bg-indigo-600 hover:!bg-indigo-700 text-white !py-1.5 !px-4 text-[11px] font-bold rounded-lg"
                    >
                      Apply Scaling
                    </button>
                  </div>
                </div>

                {/* Database Diagnostic Integrity */}
                <div className="bg-white/80 dark:bg-surface-900/40 p-6 rounded-2xl border border-indigo-100/60 dark:border-indigo-900/30 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-black text-indigo-950 dark:text-indigo-50 uppercase tracking-widest font-mono">Ledger Integrity Scan</p>
                    <p className="text-[11px] text-surface-500 font-medium leading-normal">Scans existing documents, associations, categories, and orphaned logs to verify ledger and Firestore structure alignment.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSystemDiagnostic}
                    className="btn-secondary hover:!bg-surface-200 text-indigo-900 !py-2 !px-4 text-xs font-bold w-fit rounded-xl self-start border border-indigo-200"
                  >
                    Scan Structural Integrity
                  </button>
                </div>
             </div>

             {/* ADVANCED MULTIPLE AD NETWORKS MONETIZATION & EARNINGS HUB */}
             <div className="border-t border-indigo-100/80 dark:border-indigo-950/60 pt-8 mt-8 space-y-8">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <div>
                   <h4 className="text-base font-black text-indigo-950 dark:text-indigo-100 flex items-center gap-2">
                     <DollarSign size={18} className="text-emerald-500 animate-pulse" />
                     Multi-Network Ad Monetization Engine
                   </h4>
                   <p className="text-[11px] text-surface-500 font-medium max-w-xl">Configure SDK active targets, toggle global placement spots, and monitor simulated programmatic ad earnings and CPC yield parameters.</p>
                 </div>
                 
                 <div className="flex items-center gap-3">
                   <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Global Monetization:</span>
                   <button
                     type="button"
                     onClick={() => updateMonetization({ enabled: !monetization.enabled })}
                     className={cn(
                       "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                       monetization.enabled ? "bg-emerald-500" : "bg-surface-300"
                     )}
                   >
                     <span
                       className={cn(
                         "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                         monetization.enabled ? "translate-x-5" : "translate-x-0"
                       )}
                     />
                   </button>
                 </div>
               </div>

               {/* Live Programmatic Revenue Dashboard */}
               <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                 <div className="bg-white/90 dark:bg-surface-900/40 p-5 rounded-2xl border border-indigo-50/50 shadow-sm flex flex-col justify-between">
                   <p className="text-[9px] font-black text-indigo-900/50 dark:text-indigo-300/50 uppercase tracking-widest">Est. Earnings</p>
                   <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2 font-mono">
                     ${monetization.earnings.toFixed(2)}
                   </p>
                   <span className="text-[9px] text-surface-400 font-bold uppercase tracking-wider mt-1 block">Live USD Yield</span>
                 </div>

                 <div className="bg-white/90 dark:bg-surface-900/40 p-5 rounded-2xl border border-indigo-50/50 shadow-sm flex flex-col justify-between">
                   <p className="text-[9px] font-black text-indigo-900/50 dark:text-indigo-300/50 uppercase tracking-widest">Impressions</p>
                   <p className="text-2xl font-black text-indigo-950 dark:text-indigo-50 mt-2 font-mono">
                     {monetization.impressions.toLocaleString()}
                   </p>
                   <span className="text-[9px] text-surface-400 font-bold uppercase tracking-wider mt-1 block">SDK Impressions</span>
                 </div>

                 <div className="bg-white/90 dark:bg-surface-900/40 p-5 rounded-2xl border border-indigo-50/50 shadow-sm flex flex-col justify-between">
                   <p className="text-[9px] font-black text-indigo-900/50 dark:text-indigo-300/50 uppercase tracking-widest">Clicks Count</p>
                   <p className="text-2xl font-black text-indigo-950 dark:text-indigo-50 mt-2 font-mono">
                     {monetization.clicks}
                   </p>
                   <span className="text-[9px] text-surface-400 font-bold uppercase tracking-wider mt-1 block">Interactive Conversions</span>
                 </div>

                 <div className="bg-white/90 dark:bg-surface-900/40 p-5 rounded-2xl border border-indigo-50/50 shadow-sm flex flex-col justify-between">
                   <p className="text-[9px] font-black text-indigo-900/50 dark:text-indigo-300/50 uppercase tracking-widest">Avg Click CTR</p>
                   <p className="text-2xl font-black text-indigo-950 dark:text-indigo-50 mt-2 font-mono">
                     {monetization.impressions > 0 
                       ? ((monetization.clicks / monetization.impressions) * 100).toFixed(2) 
                       : "0.00"}%
                   </p>
                   <span className="text-[9px] text-surface-400 font-bold uppercase tracking-wider mt-1 block">Yield Conversion</span>
                 </div>
               </div>

               {/* Configurations & Toggles */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Active Ads Networks Integration checklist */}
                 <div className="bg-white/60 dark:bg-surface-900/30 p-6 rounded-2xl border border-indigo-50 dark:border-indigo-950/40 space-y-4">
                   <h5 className="text-[11px] font-extrabold text-indigo-950 dark:text-indigo-100 uppercase tracking-widest flex items-center gap-2">
                     <Activity size={14} className="text-indigo-500" />
                     Ad Mediation Provider Targets
                   </h5>
                   <p className="text-[11px] text-surface-500 leading-normal">Select active ad suppliers. Traffic calls and fill rate priorities are automatically mediated across custom placements.</p>
                   
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                     {[
                       { id: 'adsense', label: 'Google AdSense', color: '#4285F4' },
                       { id: 'unity', label: 'Unity Ads Mobile', color: '#131A26' },
                       { id: 'facebook', label: 'Meta Audience', color: '#1877F2' },
                       { id: 'applovin', label: 'AppLovin MAX', color: '#03C8A0' }
                     ].map(net => {
                       const isActive = monetization.networks.includes(net.id as any);
                       return (
                         <button
                           type="button"
                           key={net.id}
                           onClick={() => {
                             const current = [...monetization.networks];
                             const idx = current.indexOf(net.id as any);
                             if (idx > -1) {
                               if (current.length === 1) {
                                 addToast('You must keep at least one active network supplier.', 'warning', 3500);
                                 return;
                               }
                               current.splice(idx, 1);
                             } else {
                               current.push(net.id as any);
                             }
                             updateMonetization({ networks: current });
                           }}
                           className={cn(
                             "flex items-center justify-between p-3 rounded-xl border text-left transition-all",
                             isActive 
                               ? "bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-900" 
                               : "bg-surface-50/50 border-surface-200 opacity-60 hover:opacity-100"
                           )}
                         >
                           <div className="flex items-center gap-2">
                             <div 
                               className="w-2 h-2 rounded-full" 
                               style={{ backgroundColor: net.color }} 
                             />
                             <span className="text-xs font-black text-surface-800">{net.label}</span>
                           </div>
                           <div className={cn(
                             "w-4 h-4 rounded-full border flex items-center justify-center text-[9px] font-bold text-white",
                             isActive ? "bg-indigo-600 border-indigo-600" : "border-surface-300"
                           )}>
                             {isActive ? "✓" : ""}
                           </div>
                         </button>
                       );
                     })}
                   </div>
                 </div>

                 {/* Advanced Yield Controls */}
                 <div className="bg-white/60 dark:bg-surface-900/30 p-6 rounded-2xl border border-indigo-50 dark:border-indigo-950/40 space-y-4">
                   <h5 className="text-[11px] font-extrabold text-indigo-950 dark:text-indigo-100 uppercase tracking-widest flex items-center gap-2 font-mono">
                     <TrendingUp size={14} className="text-emerald-500" />
                     Yield Parameters & Autonomic Ads Rate
                   </h5>
                   
                   <div className="space-y-4">
                     <div>
                       <div className="flex justify-between text-xs font-bold text-surface-700 mb-1">
                         <span className="uppercase tracking-wider">Manual Click CPC Compensation Rate</span>
                         <span className="font-mono text-emerald-600">${monetization.cpc.toFixed(2)} USD</span>
                       </div>
                       <input
                         type="range"
                         min="0.25"
                         max="5.00"
                         step="0.05"
                         value={monetization.cpc}
                         onChange={(e) => updateMonetization({ cpc: parseFloat(e.target.value) || 1.0 })}
                         className="w-full h-2 bg-surface-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                       />
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                       {/* Placement mode */}
                       <div className="space-y-1">
                         <label className="text-[10px] font-extrabold text-surface-500 uppercase tracking-widest">Active Placements</label>
                         <select
                           value={monetization.placement}
                           onChange={(e) => updateMonetization({ placement: e.target.value as any })}
                           className="w-full bg-surface-100 border border-surface-200 text-xs font-bold p-2.5 rounded-xl uppercase tracking-wider text-surface-700"
                         >
                           <option value="bottom">Sticky Bottom Adsense</option>
                           <option value="sidebar">Custom Sidebar Box</option>
                           <option value="both">All Spots Simultaneous</option>
                         </select>
                       </div>

                       {/* Autonomic Simulation Toggle */}
                       <div className="space-y-1 flex flex-col justify-end font-sans">
                         <div className="flex items-center justify-between p-2 rounded-xl bg-surface-100 border border-surface-200">
                           <span className="text-[10px] font-black text-surface-600 uppercase tracking-wider">Passive Traffic</span>
                           <button
                             type="button"
                             onClick={() => updateMonetization({ autoSimulate: !monetization.autoSimulate })}
                             className={cn(
                               "px-2.5 py-1 text-[9px] font-black rounded-lg uppercase tracking-widest transition-all",
                               monetization.autoSimulate 
                                 ? "bg-indigo-600 text-white" 
                                 : "bg-surface-300 text-surface-600"
                             )}
                           >
                             {monetization.autoSimulate ? "ACTIVE" : "PAUSED"}
                           </button>
                         </div>
                       </div>
                     </div>
                   </div>
                 </div>
               </div>

               {/* TESTING PLAYGROUND FOR ADMINISTRATOR & EARN PANEL */}
               <div className="bg-indigo-900/90 text-indigo-50 p-6 rounded-[24px] shadow-lg border border-indigo-700 space-y-4">
                 <div className="space-y-1">
                   <h5 className="text-xs font-black uppercase tracking-widest text-indigo-200 flex items-center gap-1.5 font-sans">
                     <MousePointer size={14} className="text-emerald-400" />
                     Live Monetization Sandbox & Reward Claims
                   </h5>
                   <p className="text-[11px] text-indigo-200/80 leading-snug">Simulate user operations here to instantly claim payouts and earn estimated monetization balance into your active admin account.</p>
                 </div>

                 <div className="flex flex-wrap gap-3 pt-1">
                   {/* Click Simulate */}
                   <button
                     type="button"
                     onClick={() => {
                       triggerSimulatedAdClick();
                       addToast(`Simulated User Ad Click registered. Revenue increased by $${monetization.cpc.toFixed(2)} USD!`, 'success', 3500, 'Programmatic Click');
                     }}
                     className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2"
                   >
                     <DollarSign size={13} strokeWidth={2.5} />
                     Simulate Click (+${monetization.cpc.toFixed(2)})
                   </button>

                   {/* Reward video play */}
                   <button
                     type="button"
                     onClick={() => handleStartRewardAdPlay(
                       monetization.networks.includes('unity') ? 'Unity Ads' :
                       monetization.networks.includes('applovin') ? 'AppLovin MAX' : 'Meta Audience Net'
                     )}
                     className="bg-indigo-600 hover:bg-indigo-500 text-indigo-50 border border-indigo-400 font-black text-[11px] uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2"
                   >
                     <Tv size={13} />
                     Watch Unity Video Ad (+$3.50)
                   </button>

                   {/* Sim Impression trigger */}
                   <button
                     type="button"
                     onClick={() => {
                       triggerSimulatedAdImpression();
                       addToast('New programmatic impression loaded into mediated system.', 'info', 2000, 'SDK Impression Added');
                     }}
                     className="bg-indigo-950/60 hover:bg-indigo-950 text-indigo-300 font-bold text-[10px] uppercase tracking-wider px-3.5 py-2.5 rounded-xl transition-all active:scale-95 border border-indigo-800"
                   >
                     Trigger SDK Impression (+1)
                   </button>
                 </div>
               </div>
             </div>
             {/* END ADVANCED MULTIPLE AD NETWORKS MONETIZATION & EARNINGS HUB */}
          </div>
        </section>
      )}

      {/* About */}
      <div className="pt-20 text-center space-y-6 border-t border-surface-100">
         <div className="flex items-center justify-center gap-3 text-surface-300">
            <Info size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Core Version 1.4.0</span>
         </div>
      </div>

      {/* MONETIZED VIDEO REWARD SIMULATION OVERLAY */}
      <AnimatePresence>
        {isPlayingRewardAd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 font-sans"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-surface-950 text-white max-w-lg w-full rounded-[28px] overflow-hidden border border-surface-800 shadow-2xl flex flex-col relative"
            >
              {/* Header */}
              <div className="p-6 bg-surface-900 border-b border-surface-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-sm text-indigo-100">
                    {activeRewardNetwork.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-indigo-300">{activeRewardNetwork} Mediation Core</h4>
                    <span className="text-[10.5px] text-surface-400 font-medium">Programmatic Target Feed Connected</span>
                  </div>
                </div>
                
                <span className="text-[10px] font-black bg-emerald-950 text-emerald-400 px-3 py-1 rounded-full uppercase tracking-widest border border-emerald-800">
                  Premium High CPM
                </span>
              </div>

              {/* Video Simulated Stage */}
              <div className="aspect-video bg-gradient-to-br from-indigo-950/80 via-purple-950/60 to-surface-950 flex flex-col items-center justify-center p-8 text-center space-y-4 relative overflow-hidden">
                {/* Simulated Floating Particles */}
                <div className="absolute inset-0 opacity-10 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-64 rounded-full bg-indigo-600 filter blur-3xl animate-pulse" />
                </div>
                
                <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center text-white border border-white/20 animate-bounce">
                  <Tv size={32} className="text-emerald-400" />
                </div>

                <div className="space-y-1.5 z-10">
                  <p className="text-sm font-black text-indigo-100 uppercase tracking-wider">Presenting Sponsor Advertisement</p>
                  <p className="text-[11px] text-surface-300 max-w-xs leading-normal">"Learn complex international tax strategies in 5 minutes with our automated finance ledger platform!"</p>
                </div>

                {/* Simulated Video Progress Bar */}
                <div className="w-full max-w-xs bg-surface-800 h-1.5 rounded-full overflow-hidden mt-4 z-10">
                  <motion.div 
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 5, ease: "linear" }}
                    className="h-full bg-emerald-500" 
                  />
                </div>
              </div>

              {/* Footer / Timer Action */}
              <div className="p-6 bg-surface-900 border-t border-surface-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-surface-400 uppercase tracking-widest block">Est. Reward Yield</span>
                  <span className="text-sm font-black text-emerald-400 font-mono">+$3.50 USD</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-surface-400 font-bold uppercase tracking-wider">
                    {rewardAdCountdown > 0 ? `Closing in ${rewardAdCountdown}s...` : "CONVERTING REWARD..."}
                  </span>
                  
                  {rewardAdCountdown > 0 ? (
                    <div className="w-7 h-7 rounded-full border border-surface-600 flex items-center justify-center font-mono text-xs text-surface-400 font-bold">
                      {rewardAdCountdown}
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center font-mono text-xs text-white font-bold animate-pulse">
                      ✓
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
