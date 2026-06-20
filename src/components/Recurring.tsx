import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { Repeat, Calendar, Trash2, AlertCircle, Clock, X, Plus, ChevronDown, Pencil } from 'lucide-react';

export function Recurring() {
  const { recurring, settings, addRecurring, updateRecurring, deleteRecurring } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);

  return (
    <div className="space-y-4 md:space-y-6 pb-36 sm:pb-40 md:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 card-professional p-4 sm:p-5">
        <div className="space-y-1">
           <h2 className="text-2xl font-black tracking-tight text-surface-900 dark:text-surface-900">Subscription</h2>
        </div>
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-recurring-trigger"
        onClick={() => {
          setEditingItem(null);
          setIsModalOpen(true);
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Add Subscription / Bill"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* 100% responsive, beautiful list of subscription notes */}
      <div className="flex flex-col gap-2.5">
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

      {isModalOpen && (
        <RecurringModal 
          item={editingItem}
          settings={settings}
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }} 
          onSave={(data: any) => {
            if (editingItem) {
              updateRecurring(editingItem.id, data);
            } else {
              addRecurring(data);
            }
          }}
          onDelete={editingItem ? () => {
            deleteRecurring(editingItem.id);
            setIsModalOpen(false);
            setEditingItem(null);
          } : undefined}
        />
      )}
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
    <motion.div 
      whileHover={{ y: -2, scale: 1.005 }}
      onClick={onEdit}
      className="card-professional overflow-hidden relative p-4 px-5 hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-surface-200 dark:border-surface-300/30 bg-white dark:bg-surface-50 cursor-pointer"
    >
      {/* Visual Urgency Indicator Ribbon */}
      <div className={cn("absolute left-0 top-0 bottom-0 w-1", urgencyProps.indicator)} />

      {/* Left: icon/visual, name and category meta info */}
      <div className="flex items-center gap-3.5 pl-1 min-w-0 md:w-1/3 text-left">
        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 shadow-sm border transition-transform duration-300", urgencyProps.bg, urgencyProps.text, urgencyProps.border)}>
          <Repeat size={14} strokeWidth={2.5} />
        </div>
        <div className="min-w-0 pr-2">
          <h3 className="font-black text-surface-900 dark:text-surface-900 text-sm sm:text-base tracking-tight truncate leading-tight">
            {item.name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider bg-surface-200 dark:bg-surface-300 text-surface-800 dark:text-surface-900 border border-surface-300/30">
              {item.frequency}
            </span>
            <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider bg-surface-200/50 dark:bg-surface-300/55 text-surface-700 dark:text-surface-850 border border-surface-300/20">
              {item.category}
            </span>
          </div>
        </div>
      </div>

      {/* Center: Next date timeline & Member responsibilities */}
      <div className="flex-1 min-w-0 grid grid-cols-2 gap-4 md:px-8 border-t md:border-t-0 border-surface-200 dark:border-surface-200/20 pt-3 md:pt-0 text-left">
        <div className="space-y-1">
          <p className="text-[10px] font-extrabold text-surface-500 dark:text-surface-600 uppercase tracking-widest leading-none font-mono">NEXT DATE</p>
          <div className="flex items-center gap-1.5 mt-2">
            <Calendar size={13} className="text-surface-500" strokeWidth={2.5} />
            <span className="text-xs sm:text-sm font-black text-surface-800 dark:text-surface-900 tabular-nums">
              {new Date(item.nextDate).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>

        <div className="space-y-1 md:text-right text-left">
          <p className="text-[10px] font-extrabold text-surface-500 dark:text-surface-600 uppercase tracking-widest leading-none font-mono">RESPONSIBLE</p>
          <div className="flex items-center gap-2 mt-2 md:justify-end">
            <div 
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white shadow-sm shrink-0 uppercase" 
              style={{ backgroundColor: member?.color || '#2962FF' }}
              title={member?.name}
            >
              {member?.name ? member.name[0] : 'S'}
            </div>
            <span className="text-xs sm:text-sm font-bold text-surface-800 dark:text-surface-900 truncate">
              {member?.name || 'Self'}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Amount details & days left urgency badge */}
      <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-surface-200 dark:border-surface-200/20 shrink-0 text-left md:text-right">
        <div className="text-left md:text-right">
          <p className="text-base sm:text-lg font-black text-surface-950 dark:text-surface-950 tabular-nums tracking-tight leading-none mb-2">
            {formatCurrency(item.amount, settings.currency)}
          </p>
          <div className={cn(
            "flex items-center gap-1.5 px-3 py-0.5 rounded-full border inline-flex leading-none text-[10px] sm:text-xs font-black uppercase tracking-wider",
            urgencyProps.bg, urgencyProps.text, urgencyProps.border
          )}>
            {daysUntil <= 3 ? <AlertCircle size={10} strokeWidth={3} /> : <Clock size={10} strokeWidth={3} />}
            <span>{daysUntil <= 0 ? 'Due Today' : `${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} left`}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}function RecurringModal({ onClose, onSave, onDelete, item }: any) {
  const { categories, settings } = useApp();
  const [formData, setFormData] = useState({
    name: item ? item.name : '',
    amount: item ? item.amount.toString() : '',
    frequency: item ? item.frequency : 'monthly',
    category: item ? item.category : (categories[0]?.name || ''),
    nextDate: item ? item.nextDate : new Date(new Date().setDate(new Date().getDate() + 30)).toISOString().split('T')[0],
    memberId: item ? item.memberId : (settings.members[0]?.id || '')
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
       <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-surface-100 rounded-3xl p-5 sm:p-6 w-full max-w-lg shadow-xl border border-surface-300 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-surface-200 dark:border-surface-700/50">
          <div>
            <h2 className="text-lg font-bold text-surface-900 tracking-tight">{item ? 'Edit Note Item' : 'Add Note Item'}</h2>
            <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider mt-0.5">{item ? 'Configure subscription adjustments' : 'Configure subscription details'}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full transition-all text-surface-400 hover:text-surface-900 hover:bg-surface-200/50">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...formData, amount: Number(formData.amount) });
          onClose();
        }} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Description</label>
            <input 
              required
              className="input-standard"
              placeholder="e.g. Netflix, Rent, Gym"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-bold">$</span>
                <input 
                  required
                  type="number"
                  className="input-standard pl-10"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Frequency</label>
              <div className="relative">
                <select 
                  className="input-standard appearance-none pr-10"
                  value={formData.frequency}
                  onChange={(e) => setFormData({...formData, frequency: e.target.value as any})}
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={16} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Category</label>
              <div className="relative">
                <select 
                  className="input-standard appearance-none pr-10"
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                >
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={16} />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Next Date</label>
              <input 
                required
                type="date"
                className="input-standard"
                value={formData.nextDate}
                onChange={(e) => setFormData({...formData, nextDate: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Responsible Member</label>
            <div className="relative">
              <select 
                 className="input-standard appearance-none pr-10"
                 value={formData.memberId}
                 onChange={(e) => setFormData({...formData, memberId: e.target.value})}
              >
                {settings.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={16} />
            </div>
          </div>

          <div className="pt-4 border-t border-surface-200 dark:border-surface-700/50 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
             <button
               type="button" 
               onClick={onClose} 
               className="px-4 py-2.5 text-xs font-black text-surface-600 hover:text-surface-950 hover:bg-surface-200/50 bg-transparent rounded-xl transition-all"
             >
               Close
             </button>
             {onDelete && (
                <button 
                  type="button" 
                  onClick={onDelete} 
                  className="px-4 py-2.5 text-xs font-black text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 rounded-xl transition-all"
                >
                  Delete
                </button>
             )}
             <button 
               type="submit" 
               className="px-6 py-2.5 text-xs font-black bg-primary hover:brightness-110 text-white rounded-xl transition-all shadow-sm"
             >
               Save
             </button>
          </div>
        </form>
       </motion.div>
    </div>
  );
}
