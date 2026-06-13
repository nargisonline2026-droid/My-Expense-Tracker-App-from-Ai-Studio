import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { Repeat, Calendar, Trash2, PlusCircle, AlertCircle, Clock, CheckCircle2, X, Plus, ChevronDown } from 'lucide-react';

export function Recurring() {
  const { recurring, settings, addRecurring, deleteRecurring } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-4 md:space-y-6 pb-36 sm:pb-40 md:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 card-professional p-4 sm:p-6 md:p-8">
        <div className="space-y-1">
           <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">Subscription Ledger</span>
           <h2 className="text-3xl font-bold tracking-tight text-surface-900 mt-1.5">Recurring Flow</h2>
           <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Management of subscriptions and fixed monthly costs</p>
        </div>
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-recurring-trigger"
        onClick={() => setIsModalOpen(true)}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Add Subscription / Bill"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recurring.map(item => (
          <RecurringCard 
            key={item.id} 
            item={item} 
            settings={settings} 
            onDelete={() => deleteRecurring(item.id)} 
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
          onClose={() => setIsModalOpen(false)} 
          onSave={addRecurring}
        />
      )}
    </div>
  );
}

function RecurringCard({ item, settings, onDelete }: any) {
  const daysUntil = Math.ceil((new Date(item.nextDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
  const member = settings.members.find((m: any) => m.id === item.memberId);

  return (
    <div className="card-professional !p-8 transition-all hover:shadow-xl group">
      <div className="flex items-start justify-between mb-8">
         <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-surface-50 text-black rounded-xl flex items-center justify-center shadow-sm transition-colors group-hover:bg-black group-hover:text-white">
               <Repeat size={20} />
            </div>
            <div>
               <h3 className="font-bold text-black text-lg leading-none tracking-tight">{item.name}</h3>
               <span className="text-[9px] font-bold text-surface-400 uppercase tracking-wider mt-2 block">
                 {item.frequency} • {item.category}
               </span>
            </div>
         </div>
         <button onClick={onDelete} className="p-2 text-surface-300 hover:text-danger hover:bg-danger/5 rounded-lg transition-all opacity-0 group-hover:opacity-100">
            <Trash2 size={16} />
         </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
         <div className="p-4 bg-surface-50 rounded-2xl border border-surface-100">
            <p className="text-[9px] font-bold text-surface-400 uppercase mb-1 tracking-wider">Amount</p>
            <p className="text-xl font-bold text-black tabular-nums tracking-tight">{formatCurrency(item.amount, settings.currency)}</p>
         </div>
         <div className={cn(
           "p-4 rounded-2xl border",
           daysUntil <= 3 ? "bg-danger/5 border-danger/10" : daysUntil <= 7 ? "bg-warning/5 border-warning/10" : "bg-primary/5 border-primary/10"
         )}>
            <p className="text-[9px] font-bold uppercase mb-1 tracking-wider text-surface-400">Next Date</p>
            <p className="text-sm font-bold text-black tabular-nums tracking-tight">{new Date(item.nextDate).toLocaleDateString(undefined, { month: 'short', day: '2-digit' })}</p>
         </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-surface-100">
         <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold text-white shadow-sm" style={{ backgroundColor: member?.color }}>
              {member?.name[0]}
            </div>
            <span className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">{member?.name}</span>
         </div>
         <div className={cn(
           "flex items-center gap-1.5 px-3 py-1 rounded-md border",
           daysUntil <= 3 ? "bg-danger/10 text-danger border-danger/20" : 
           daysUntil <= 7 ? "bg-warning/10 text-warning border-warning/20" : 
           "text-surface-500 border-surface-200 bg-surface-50"
         )}>
            {daysUntil <= 3 ? <AlertCircle size={10} strokeWidth={3} /> : <Clock size={10} strokeWidth={3} />}
            <span className="text-[10px] font-bold uppercase tracking-wider">{daysUntil} {daysUntil === 1 ? 'day' : 'days'} left</span>
         </div>
      </div>
    </div>
  );
}

function RecurringModal({ onClose, onSave }: any) {
  const { categories, settings } = useApp();
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    frequency: 'monthly',
    category: categories[0]?.name,
    nextDate: new Date(new Date().setDate(new Date().getDate() + 30)).toISOString().split('T')[0],
    memberId: settings.members[0]?.id
  });  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
       <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-surface-100 rounded-3xl p-8 w-full max-w-lg shadow-xl border border-surface-300 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-surface-900 tracking-tight">Add Recurring Item</h2>
            <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider mt-1">Configure subscription details</p>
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
             <button type="submit" className="btn-primary w-full py-4 text-sm">Save Recurring Item</button>
          </div>
        </form>
       </motion.div>
    </div>
  );
}
