import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { motion } from 'motion/react';
import { Repeat, Calendar, Trash2, AlertCircle, Clock, X, Plus, ChevronDown, Pencil, FilePlus, FileText, Edit2, DollarSign, RefreshCw, LayoutGrid, Users, Save, User } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';

export function Recurring() {
  const { recurring, settings, addRecurring, updateRecurring, deleteRecurring, categories, addCategory } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  return (
    <div id="recurring-view" className="pb-12 bg-surface-50 min-h-screen relative overflow-hidden -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8">
      {/* Blue Header Section */}
      <div className="bg-[#386df6] px-6 pt-12 pb-24 rounded-b-[40px] text-white">
        <div className="flex items-center justify-between mb-2">
           <button className="text-white hover:text-white/80 p-2 -ml-2 transition-colors">
              <div className="w-5 h-5" />
           </button>
           <h2 className="text-xl font-bold tracking-wide">Subscription</h2>
           <button className="text-white hover:text-white/80 p-2 -mr-2 transition-colors">
              <div className="w-5 h-5 rounded-md border-2 border-white flex items-center justify-center relative">
                 <div className="absolute top-0 left-1 w-1 h-1 bg-white rounded-full -mt-1.5"></div>
                 <div className="absolute top-0 right-1 w-1 h-1 bg-white rounded-full -mt-1.5"></div>
              </div>
           </button>
        </div>
      </div>

      {/* Overlapping Summary Card */}
      <div className="px-6 -mt-16 relative z-10 max-w-2xl mx-auto">
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.1)] border border-slate-100 flex items-center justify-between">
           <div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">Active Subscriptions</h3>
              <p className="text-[11px] font-medium text-slate-400">Total monthly fixed bills</p>
           </div>
           <div className="flex items-center justify-center w-12 h-12 bg-blue-50 text-[#386df6] rounded-2xl font-black text-lg">
              {recurring.length}
           </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:gap-3 px-4 sm:px-6 max-w-2xl mx-auto mt-4 pb-20">
        {recurring.map(item => (
          <RecurringCard 
            key={item.id} 
            item={item} 
            settings={settings} 
            onDelete={() => deleteRecurring(item.id)} 
            onEdit={() => {
              setEditingItem(item);
              setIsModalOpen(true);
            }}
          />
        ))}
        {recurring.length === 0 && (
           <div className="col-span-full py-20 bg-surface-50 border border-dashed border-surface-200 rounded-3xl flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 bg-surface-200 rounded-2xl shadow-sm flex items-center justify-center text-surface-400">
                <Repeat size={32} />
              </div>
              <div>
                 <p className="font-bold text-surface-900 text-xl tracking-tight">No Recurring Items</p>
                 <p className="text-sm text-surface-400 max-w-sm mx-auto mt-1 font-medium">Track your subscriptions and fixed bills to automate your budget projections.</p>
              </div>
              <button 
                 onClick={() => setIsModalOpen(true)}
                 className="btn-secondary"
              >
                 Add First Entry
              </button>
           </div>
        )}
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-recurring-trigger"
        onClick={() => {
          setEditingItem(null);
          setIsModalOpen(true);
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-[#386df6] text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(56, 109, 246, 0.4)` }}
        title="Add Subscription / Bill"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {isModalOpen && (
        <RecurringModal 
          item={editingItem}
          settings={settings}
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }} 
          onSave={(data: any) => {
            const categoryName = (data.category || '').trim();
            if (categoryName) {
              const exists = categories.some(c => (c.name || '').toLowerCase() === categoryName.toLowerCase());
              if (!exists) {
                const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
                const randomColor = colors[Math.floor(Math.random() * colors.length)];
                addCategory({
                  name: categoryName,
                  budget: 0,
                  icon: 'Tag',
                  color: randomColor,
                  isEssential: false
                });
              }
            }
            if (editingItem) {
              updateRecurring(editingItem.id, data);
            } else {
              addRecurring(data);
            }
          }}
          onDelete={editingItem ? () => {
            setItemToDelete(editingItem.id);
            setIsDeleteModalOpen(true);
          } : undefined}
        />
      )}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Subscription"
        message="Are you sure you want to delete this subscription? This action cannot be undone."
        onConfirm={() => {
          if (itemToDelete) {
            deleteRecurring(itemToDelete);
            setIsModalOpen(false);
            setEditingItem(null);
          }
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setItemToDelete(null);
        }}
      />
    </div>
  );
}

function RecurringCard({ item, settings, onDelete, onEdit }: any) {
  const daysUntil = Math.ceil((new Date(item.nextDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
  const member = settings.members.find((m: any) => m.id === item.memberId);

  // Styling properties depending on urgency with maximum high-contrast colors
  const urgencyProps = daysUntil <= 3 
    ? { 
        text: 'text-red-700 dark:text-red-300', 
        bg: 'bg-red-50 dark:bg-red-950/50', 
        border: 'border-red-400/40 dark:border-red-500/50', 
        indicator: 'bg-red-500' 
      } 
    : daysUntil <= 7 
      ? { 
          text: 'text-amber-800 dark:text-amber-300', 
          bg: 'bg-amber-50 dark:bg-amber-950/50', 
          border: 'border-amber-400/40 dark:border-amber-500/50', 
          indicator: 'bg-amber-500' 
        }
      : { 
          text: 'text-blue-700 dark:text-blue-300', 
          bg: 'bg-blue-50 dark:bg-blue-950/50', 
          border: 'border-blue-400/40 dark:border-blue-500/50', 
          indicator: 'bg-blue-500' 
        };

  return (
    <div 
      onClick={onEdit}
      className="group p-3 sm:p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden"
    >
      <div className="flex items-start sm:items-center gap-4 w-full">
        {/* Visual Urgency Indicator Ribbon */}
        {daysUntil <= 3 && <div className={cn("absolute left-0 top-0 bottom-0 w-1", urgencyProps.indicator)} />}

        {/* Left: icon/visual */}
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm mt-1 sm:mt-0", urgencyProps.bg, urgencyProps.text)}>
          <Repeat size={20} strokeWidth={2.5} />
        </div>
        
        {/* Center: Info */}
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-slate-900 text-[15px] tracking-tight leading-tight mb-1 truncate">
            {item.name}
          </h3>
          <p className="text-[11px] font-medium text-slate-400 mb-1">
             {item.frequency} • Next: {new Date(item.nextDate).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
          </p>
          <div className="flex items-center gap-2">
             <span className={cn(
               "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded leading-none",
               urgencyProps.bg, urgencyProps.text
             )}>
               {daysUntil <= 0 ? 'Due Today' : `${daysUntil} ${daysUntil === 1 ? 'day' : 'days'}`}
             </span>
             {member && (
               <span className="text-[10px] font-medium text-slate-400 truncate">
                  By {member.name}
               </span>
             )}
          </div>
        </div>

        {/* Right: Amount */}
        <div className="flex flex-col items-end shrink-0">
           <p className="text-[15px] font-bold text-slate-900 tabular-nums">
             {formatCurrency(item.amount, settings.currency)}
           </p>
        </div>
      </div>
    </div>
  );
}function RecurringModal({ onClose, onSave, onDelete, item }: any) {
  const { categories, settings } = useApp();
  
  // Find "Subscription" category as default, or fallback
  const defaultCategory = categories.find((c: any) => c.name?.toLowerCase() === 'subscription' || c.name?.toLowerCase() === 'housing')?.name || categories[0]?.name || '';

  const [formData, setFormData] = useState({
    name: item ? item.name : '',
    amount: item ? item.amount.toString() : '',
    frequency: item ? item.frequency : 'monthly',
    category: item ? item.category : defaultCategory,
    nextDate: item ? item.nextDate : new Date(new Date().setDate(new Date().getDate() + 30)).toISOString().split('T')[0],
    memberId: item ? item.memberId : (settings.members[0]?.id || '')
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
       <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-violet-100 border-dashed">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center text-violet-600">
              <FilePlus size={20} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">{item ? 'Edit Subscription' : 'Add Subscription'}</h2>
              <p className="text-[13px] font-medium text-slate-500">{item ? 'Configure subscription adjustments' : 'Configure subscription details'}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-50 text-slate-500 hover:text-slate-900 transition-all">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...formData, amount: Number(formData.amount) });
          onClose();
        }} className="space-y-4">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 uppercase tracking-wider ml-1">
              <FileText size={12} strokeWidth={2.5} /> DESCRIPTION
            </label>
            <div className="relative">
              <div className="absolute left-1.5 top-1.5 bottom-1.5 w-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-500">
                <Edit2 size={16} strokeWidth={2} />
              </div>
              <input 
                required
                className="w-full bg-white border border-violet-100 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 rounded-xl py-3 pl-14 pr-4 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 transition-all outline-none"
                placeholder="e.g. Netflix, Rent, Gym"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 uppercase tracking-wider ml-1">
                <DollarSign size={12} strokeWidth={2.5} /> AMOUNT
              </label>
              <div className="relative">
                <div className="absolute left-1.5 top-1.5 bottom-1.5 w-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-500 font-bold">
                  {getCurrencySymbol(settings.currency)}
                </div>
                <input 
                  required
                  type="number"
                  step="0.01"
                  className="w-full bg-white border border-violet-100 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 rounded-xl py-3 pl-14 pr-4 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 transition-all outline-none"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 uppercase tracking-wider ml-1">
                <RefreshCw size={12} strokeWidth={2.5} /> FREQUENCY
              </label>
              <div className="relative">
                <div className="absolute left-1.5 top-1.5 bottom-1.5 w-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-500 pointer-events-none">
                  <Calendar size={16} strokeWidth={2} />
                </div>
                <select 
                  className="w-full bg-white border border-violet-100 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 rounded-xl py-3 pl-14 pr-10 text-[15px] font-medium text-slate-900 transition-all outline-none appearance-none"
                  value={formData.frequency}
                  onChange={(e) => setFormData({...formData, frequency: e.target.value as any})}
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-violet-600 pointer-events-none" size={16} strokeWidth={2} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 uppercase tracking-wider ml-1">
                <LayoutGrid size={12} strokeWidth={2.5} /> CATEGORY
              </label>
              <div className="relative">
                <div className="absolute left-1.5 top-1.5 bottom-1.5 w-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-500 pointer-events-none">
                  <LayoutGrid size={16} strokeWidth={2} />
                </div>
                <input 
                  required
                  type="text"
                  list="recurring-categories-list"
                  placeholder="Type or select category"
                  className="w-full bg-white border border-violet-100 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 rounded-xl py-3 pl-14 pr-4 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 transition-all outline-none"
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                />
                <datalist id="recurring-categories-list">
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 uppercase tracking-wider ml-1">
                <Calendar size={12} strokeWidth={2.5} /> NEXT DATE
              </label>
              <div className="relative">
                <div className="absolute left-1.5 top-1.5 bottom-1.5 w-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-500 pointer-events-none">
                  <Calendar size={16} strokeWidth={2} />
                </div>
                <input 
                  required
                  type="date"
                  className="w-full bg-white border border-violet-100 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 rounded-xl py-3 pl-14 pr-4 text-[15px] font-medium text-slate-900 transition-all outline-none"
                  value={formData.nextDate}
                  onChange={(e) => setFormData({...formData, nextDate: e.target.value})}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 uppercase tracking-wider ml-1">
              <Users size={12} strokeWidth={2.5} /> RESPONSIBLE MEMBER
            </label>
            <div className="relative">
              <div className="absolute left-1.5 top-1.5 bottom-1.5 w-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-500 pointer-events-none">
                <User size={16} strokeWidth={2} />
              </div>
              <select 
                 className="w-full bg-white border border-violet-100 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20 rounded-xl py-3 pl-14 pr-10 text-[15px] font-medium text-slate-900 transition-all outline-none appearance-none"
                 value={formData.memberId}
                 onChange={(e) => setFormData({...formData, memberId: e.target.value})}
              >
                {settings.members.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-violet-600 pointer-events-none" size={16} strokeWidth={2} />
            </div>
          </div>

          <div className="pt-4 flex flex-col gap-2 mt-4">
             <button 
               type="submit" 
               className="w-full py-3.5 flex items-center justify-center gap-2 text-[15px] font-bold bg-[#9b51e0] hover:bg-[#8a42c8] text-white rounded-xl transition-colors shadow-sm"
             >
               <Save size={18} /> Save
             </button>
             <button
               type="button" 
               onClick={onClose} 
               className="w-full py-3.5 flex items-center justify-center gap-2 text-[15px] font-bold text-violet-600 hover:bg-violet-50 bg-white border border-violet-200 rounded-xl transition-colors shadow-sm"
             >
               <X size={18} /> Close
             </button>
             {onDelete && (
                <button 
                  type="button" 
                  onClick={onDelete} 
                  className="w-full mt-2 py-3.5 flex items-center justify-center gap-2 text-[15px] font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 bg-white rounded-xl transition-colors shadow-sm"
                >
                  <Trash2 size={18} /> Delete Subscription
                </button>
             )}
          </div>
        </form>
       </motion.div>
    </div>
  );
}
