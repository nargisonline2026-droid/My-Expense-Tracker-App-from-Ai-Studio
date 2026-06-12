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

  const [notificationPermission, setNotificationPermission] = useState<string>(
    'Notification' in window ? Notification.permission : 'unsupported'
  );

  React.useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const handleToggleNotifications = async () => {
    const isCurrentlyEnabled = settings.budgetAlertsEnabled;
    if (!isCurrentlyEnabled) {
      if (!('Notification' in window)) {
        updateSettings({ budgetAlertsEnabled: true });
        setNotificationPermission('unsupported');
        addToast("Notification warnings enabled! Standard in-app alerts will protect your wallet.", "success");
        return;
      }
      
      try {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        if (permission === 'granted') {
          updateSettings({ budgetAlertsEnabled: true });
          addToast("Rich push notifications enabled successfully!", "success");
          new Notification("Budget Alerts Activated", {
            body: "You will now receive instant warnings when any spending category crosses 80% of its budget.",
          });
        } else {
          updateSettings({ budgetAlertsEnabled: true });
          addToast("Notification permission was denied. We will use in-app alerts.", "warning");
        }
      } catch (err) {
        updateSettings({ budgetAlertsEnabled: true });
        setNotificationPermission('unsupported');
        addToast("Notification warnings enabled! Live checking is active.", "success");
      }
    } else {
      updateSettings({ budgetAlertsEnabled: false });
      addToast("Monthly budget notifications deactivated.", "info");
    }
  };

  const handleSendTestNotification = () => {
    if (!settings.budgetAlertsEnabled) {
      addToast("Please enable budget alerts first to send a test notification.", "info");
      return;
    }

    const title = "⚠️ Budget Limit Reached (Test)";
    const message = `This is a test notification. Category "Food & Dining" has reached 85% of its monthly budget!`;

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body: message });
        addToast("A test push notification has been sent!", "success");
      } catch (err) {
        console.warn("Could not fire desktop alert:", err);
        addToast("Failed to send desktop notification. Standard toast triggered.", "warning");
      }
    } else {
      addToast("Notification permissions not authorized, but standard in-app fallback alerts are active.", "info");
    }

    addToast(message, "warning", 8500, title);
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
    <div id="settings-view" className="max-w-4xl mx-auto space-y-4 md:space-y-6 pb-12 font-sans">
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

      {/* Push Notification Alerts Settings */}
      <section className="space-y-6">
        <div className="flex items-center gap-3 text-surface-900 px-1">
           <Bell size={20} className="text-primary" />
           <h3 className="text-xl font-bold tracking-tight">Notification Alerts</h3>
        </div>
        <div className="card-professional space-y-8 !p-6 sm:!p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
               <div className="space-y-1">
                  <p className="text-lg font-bold text-surface-900 tracking-tight">Monthly Budget Alerts</p>
                  <p className="text-[11px] text-surface-500 font-medium">Receive real-time push and visual warning signals the moment your monthly category spending reaches or crosses 80% of your target budget.</p>
               </div>
               <div className="shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleNotifications}
                    className={cn(
                      "flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all font-black text-[10px] uppercase tracking-wider shadow-sm",
                      settings.budgetAlertsEnabled
                        ? "bg-[#2962FF] hover:bg-[#1952e6] text-white"
                        : "bg-surface-200 hover:bg-surface-300 text-surface-700 dark:bg-surface-800 dark:hover:bg-surface-700 dark:text-surface-300"
                    )}
                  >
                    <Bell size={13} className={cn("shrink-0", settings.budgetAlertsEnabled ? "animate-pulse" : "")} />
                    <span>{settings.budgetAlertsEnabled ? "Enabled" : "Disabled"}</span>
                  </button>
               </div>
            </div>
            
            {settings.budgetAlertsEnabled && (
              <div id="settings-notification-extra-controls" className="pt-6 border-t border-surface-200 dark:border-surface-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-surface-900 leading-normal">System Permission Status</p>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full",
                        notificationPermission === 'granted' ? "bg-emerald-500 animate-ping" :
                        notificationPermission === 'denied' ? "bg-rose-500 animate-pulse" : "bg-amber-500 animate-pulse"
                      )} />
                      <span className="text-xs font-bold text-surface-600 uppercase tracking-wider">
                        {notificationPermission === 'granted' ? "Authorized & Active" :
                         notificationPermission === 'denied' ? "Blocked by Browser" :
                         notificationPermission === 'unsupported' ? "Not Supported by Browser/Capacitor" : "Default / Prompt Pending"}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {notificationPermission === 'granted' && (
                      <button
                        type="button"
                        onClick={handleSendTestNotification}
                        className="btn-secondary !text-[10px] !py-2 !px-4 font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <RefreshCw size={12} className="shrink-0 animate-spin" style={{ animationDuration: '3s' }} />
                        Send Test Notification
                      </button>
                    )}
                    {notificationPermission === 'denied' && (
                      <div className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 px-3 py-2 rounded-xl font-semibold">
                        To enable alerts, reset notification permissions in your browser URL bar.
                      </div>
                    )}
                  </div>
                </div>

                <div id="settings-budget-alert-tip" className="flex gap-3 p-4 rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 text-blue-800 dark:text-blue-300">
                  <Info size={15} className="shrink-0 mt-0.5" />
                  <p className="text-xs leading-relaxed font-semibold font-sans">
                    System warnings are automatically evaluated when transactions are recorded or tracked. You will receive notification messages when expenditure crosses <strong>80% of your category allowance limit</strong>. Customize your category limits in the <strong>Budgets</strong> tab.
                  </p>
                </div>
              </div>
            )}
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
                   onClick={connectGoogleDrive}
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

      {/* About */}
      <div className="pt-20 text-center space-y-6 border-t border-surface-100">
         <div className="flex items-center justify-center gap-3 text-surface-300">
            <Info size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Core Version 1.4.0</span>
         </div>
      </div>
    </div>
  );
}
