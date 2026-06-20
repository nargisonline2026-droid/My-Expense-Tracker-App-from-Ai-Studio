import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Settings as SettingsIcon, 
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
  UserCheck
} from 'lucide-react';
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

  return (
    <div id="settings-view" className="max-w-5xl mx-auto space-y-6 pb-12 font-sans select-none animate-fade-in text-surface-700 dark:text-surface-600">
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
                            if (confirm(`Are you sure you want to delete member ${member.name}? This will preserve historical records but reassign transactions to Unassigned.`)) {
                              deleteMember(member.id);
                              addToast?.('Seat allocation revoked', 'info');
                            }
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
                <div className="relative shrink-0 w-full sm:w-auto">
                  <select 
                    className="input-standard appearance-none pr-9 !py-2 !px-3 font-bold text-xs min-w-[150px] cursor-pointer"
                    value={settings.currency}
                    onChange={(e) => {
                      updateSettings({ currency: e.target.value });
                      addToast?.('Base currency standard updated', 'success');
                    }}
                  >
                    {Object.values(CURRENCY_DATA).map((curr) => (
                      <option key={curr.code} value={curr.code}>
                        {curr.flag} {curr.code} ({curr.symbol})
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
                    <Globe size={11} className="text-primary/60" />
                    <ChevronDown className="text-surface-500" size={11} strokeWidth={2.5} />
                  </div>
                </div>
              </div>

              {/* Theme Settings Switcher */}
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5 text-left">
                  <p className="text-sm font-extrabold text-surface-900 dark:text-surface-950 leading-tight">Visual Interface Mode</p>
                  <p className="text-xs text-surface-500 font-medium font-sans">Switch environment mode themes</p>
                </div>
                <div className="flex p-1 bg-surface-200 dark:bg-surface-300 rounded-xl border border-surface-350 dark:border-surface-200/20 shrink-0">
                  {[
                    { id: 'light', icon: Sun, label: 'Light' },
                    { id: 'dark', icon: Moon, label: 'Dark' }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        updateSettings({ theme: item.id as any });
                        addToast?.(`Layout theme changed to ${item.label}`, 'info');
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer",
                        settings.theme === item.id 
                         ? "bg-white dark:bg-surface-100 text-surface-950 shadow-sm border border-surface-200/20" 
                         : "text-surface-500 hover:text-surface-900 dark:hover:text-surface-900"
                      )}
                    >
                      <item.icon size={11} strokeWidth={2.5} />
                      <span>{item.label}</span>
                    </button>
                  ))}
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
                      onClick={async () => {
                        if (confirm("Restore snapshot from Google Drive? This will replace any local offline configurations.")) {
                          await restoreFromDrive();
                          addToast?.('Imported from personal Drive successfully', 'success');
                        }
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
               <h3 className="text-base font-extrabold tracking-tight">Offline Recovery Manager</h3>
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

      {/* Modern Console Status Bar Footer */}
      <div className="pt-6 text-center border-t border-surface-200/40 dark:border-surface-200/10">
         <div className="flex items-center justify-center gap-2 text-surface-450 dark:text-surface-500 font-semibold font-mono text-[10px] uppercase tracking-widest">
            <Info size={13} className="text-primary shrink-0" />
            <span>Interactive Console Integrated Engine v1.4.2</span>
            <span>•</span>
            <span>Security Rule: Firestore Linked Mode</span>
         </div>
      </div>
    </div>
  );
}
