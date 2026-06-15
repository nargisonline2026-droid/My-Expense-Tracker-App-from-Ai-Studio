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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 card-professional p-4 sm:p-6 md:p-8">
        <div className="space-y-1">
           <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">Subscription Ledger</span>
           <h2 className="text-3xl font-bold tracking-tight text-surface-900 mt-1.5">Subscriptions Note</h2>
           <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Management of subscriptions and fixed recurring expenses</p>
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
        />
      )}
    </div>
  );
}

function RecurringCard({ item, settings, onDelete, onEdit }: any) {
  const daysUntil = Math.ceil((new Date(item.nextDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
  const member = settings.members.find((m: any) => m.id === item.memberId);

  // Styling properties depending on urgency
  const urgencyColor = daysUntil <= 3 
    ? { text: 'text-danger dark:text-rose-400', bg: 'bg-danger/10 dark:bg-rose-950/20', border: 'border-danger/20 dark:border-rose-500/20', accent: 'bg-danger dark:bg-rose-500' } 
    : daysUntil <= 7 
      ? { text: 'text-warning dark:text-amber-400', bg: 'bg-warning/10 dark:bg-amber-950/20', border: 'border-warning/20 dark:border-amber-500/20', accent: 'bg-warning dark:bg-amber-500' }
      : { text: 'text-primary dark:text-sky-400', bg: 'bg-primary/10 dark:bg-sky-950/20', border: 'border-primary/20 dark:border-sky-500/20', accent: 'bg-primary dark:bg-sky-500' };

  return (
    <motion.div 
      whileHover={{ scale: 1.002, x: 2 }}
      className="card-professional p-2.5 px-3.5 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm rounded-xl border border-surface-200 dark:border-surface-300 bg-white dark:bg-surface-100"
      style={{ 
        borderLeft: `3px solid ${
          daysUntil <= 3 ? '#FF5252' : daysUntil <= 7 ? '#eab308' : '#2962FF'
        }` 
      }}
    >
      {/* Left: icon/visual, name and category meta info */}
      <div className="flex items-center gap-2.5 w-full sm:w-auto pl-0.5 py-0.5">
        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 shadow-sm", urgencyColor.bg, urgencyColor.text)}>
          <Repeat size={12} />
        </div>
        <div className="min-w-0 flex-1 sm:flex-initial">
          <h3 className="font-extrabold text-surface-900 dark:text-surface-900 text-[11px] sm:text-xs tracking-tight leading-none truncate">
            {item.name}
          </h3>
          <span className="text-[8px] font-black uppercase tracking-wider text-surface-500 dark:text-surface-400 mt-1 leading-none origin-left scale-90 inline-block">
            {item.frequency} • {item.category}
          </span>
        </div>
      </div>

      {/* Center: Next date timeline & Member responsibilities */}
      <div className="flex-1 w-full sm:w-auto min-w-0 px-2 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left mt-1 sm:mt-0">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider leading-none font-semibold">Next Billing Date</p>
          <div className="flex items-center gap-1 mt-1">
            <Calendar size={11} className="text-surface-400 dark:text-surface-500" />
            <span className="text-xs sm:text-sm font-black text-surface-900 dark:text-surface-900 tabular-nums leading-none">
              {new Date(item.nextDate).toLocaleDateString(undefined, { month: 'short', day: '2-digit' })}
            </span>
          </div>
        </div>

        <div className="space-y-1 sm:text-right">
          <p className="text-[10px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider leading-none font-semibold">Responsible Member</p>
          <div className="flex items-center gap-1.5 sm:justify-end mt-1">
            <div 
              className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black text-white shadow-sm shrink-0 uppercase" 
              style={{ backgroundColor: member?.color || '#2962FF' }}
              title={member?.name}
            >
              {member?.name ? member.name[0] : 'S'}
            </div>
            <span className="text-[10px] font-black text-surface-900 dark:text-surface-100 uppercase tracking-tight leading-none">
              {member?.name?.split(' ')[0]}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Amount details, days left urgency badge, and Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-surface-200/50 dark:border-surface-300/10 sm:border-t-0 shrink-0 mt-2 sm:mt-0">
        <div className="text-left sm:text-right">
          <p className={cn("text-xs sm:text-sm font-black tabular-nums tracking-tight leading-none", urgencyColor.text)}>
            {formatCurrency(item.amount, settings.currency)}
          </p>
          <div className={cn(
            "flex items-center gap-0.5 px-2 py-0.5 rounded border inline-flex mt-1 leading-none text-[8px] font-black uppercase tracking-wider",
            urgencyColor.bg, urgencyColor.text, urgencyColor.border
          )}>
            {daysUntil <= 3 ? <AlertCircle size={8} strokeWidth={3} /> : <Clock size={8} strokeWidth={3} />}
            <span>{daysUntil} {daysUntil === 1 ? 'day' : 'days'} left</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button 
            onClick={onEdit} 
            className="p-1 px-1.5 text-surface-400 hover:text-primary hover:bg-primary/5 rounded-md transition-all shrink-0 cursor-pointer"
            title="Edit Subscription"
          >
            <Pencil size={12} />
          </button>
          <div className="w-px h-5 bg-surface-200 dark:bg-surface-300/20" />
          <button 
            onClick={onDelete} 
            className="p-1 px-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-md transition-all shrink-0 cursor-pointer"
            title="Delete Subscription"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function RecurringModal({ onClose, onSave, item }: any) {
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
        className="bg-surface-100 rounded-3xl p-8 w-full max-w-lg shadow-xl border border-surface-300 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-surface-900 tracking-tight">{item ? 'Edit Recurring Item' : 'Add Recurring Item'}</h2>
            <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider mt-1">{item ? 'Configure subscription adjustments' : 'Configure subscription details'}</p>
          </div>
          <button onClick={onClose} className="p-2 transition-all text-surface-400 hover:text-surface-900">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...formData, amount: Number(formData.amount) });
          onClose();
        }} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-2">Description</label>
            <input 
              required
              className="input-standard"
              placeholder="e.g. Netflix, Rent, Gym"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-2">Amount</label>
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
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-2">Frequency</label>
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
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-2">Category</label>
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
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-2">Next Date</label>
              <input 
                required
                type="date"
                className="input-standard"
                value={formData.nextDate}
                onChange={(e) => setFormData({...formData, nextDate: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-2">Responsible Member</label>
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

          <div className="pt-4">
             <button type="submit" className="btn-primary w-full py-4 text-sm font-extrabold tracking-wide">{item ? 'Save Recurring Adjustments' : 'Save Recurring Item'}</button>
          </div>
        </form>
       </motion.div>
    </div>
  );
}
