import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { Target, Calendar, Plus, MoreHorizontal, TrendingUp, Wallet, Landmark, GraduationCap, Home, Car, CreditCard, Receipt, Briefcase, PlusCircle, Trash2, Pencil } from 'lucide-react';
import confetti from 'canvas-confetti';

export function Goals() {
  const { goals, settings, addGoal, updateGoal, deleteGoal } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any | null>(null);

  const handleUpdateProgress = (id: string, amount: number) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    const newCurrent = goal.current + Number(amount);
    updateGoal(id, { 
      current: newCurrent,
      contributions: [...goal.contributions, {
        amount: Number(amount),
        date: new Date().toISOString().split('T')[0],
        notes: 'Quick Contribution'
      }]
    });
    if (newCurrent >= goal.target) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f59e0b']
      });
    }
  };

  return (
    <div id="goals-view" className="space-y-4 md:space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 card-professional p-4 sm:p-6 md:p-8">
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">Target Projections</span>
          <h2 className="text-3xl font-bold text-surface-900 tracking-tight mt-1.5">Strategic Goals</h2>
          <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Tracking progress toward defined financial objectives</p>
        </div>
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-goals-trigger"
        onClick={() => {
          setEditingGoal(null);
          setIsModalOpen(true);
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Add Savings Goal"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      <div className="flex flex-col gap-2.5">
        {goals.map((goal) => (
          <GoalCard 
            key={goal.id} 
            goal={goal} 
            currency={settings.currency} 
            onContribute={(amt: number) => handleUpdateProgress(goal.id, amt)}
            onDelete={() => deleteGoal(goal.id)}
            onEdit={() => {
              setEditingGoal(goal);
              setIsModalOpen(true);
            }}
          />
        ))}
        {goals.length === 0 && (
          <div className="col-span-full py-20 bg-surface-200 rounded-3xl border border-dashed border-surface-300 flex flex-col items-center gap-4 text-center">
             <div className="w-16 h-16 bg-surface-100 rounded-2xl flex items-center justify-center shadow-sm">
                <Target size={28} className="text-surface-300" />
             </div>
             <div>
                <p className="font-bold text-surface-900 text-xl tracking-tight">No Active Goals</p>
                <p className="text-sm text-surface-500 max-w-sm mx-auto mt-1 font-medium">Define clear financial milestones to track your progress and stay focused on your targets.</p>
             </div>
             <button 
                onClick={() => setIsModalOpen(true)}
                className="btn-secondary"
             >
                Set First Goal
             </button>
          </div>
        )}
      </div>

      {isModalOpen && (
        <GoalModal 
          goal={editingGoal}
          onClose={() => {
            setIsModalOpen(false);
            setEditingGoal(null);
          }} 
          onSave={(data: any) => {
            if (editingGoal) {
              updateGoal(editingGoal.id, data);
            } else {
              addGoal(data);
            }
          }}
        />
      )}
    </div>
  );
}

function GoalCard({ goal, currency, onContribute, onDelete, onEdit }: any) {
  const percentage = Math.min((goal.current / goal.target) * 105, 100);
  const remaining = Math.max(goal.target - goal.current, 0);
  const [isContributing, setIsContributing] = useState(false);
  const [contributionAmount, setContributionAmount] = useState('');

  const goalTypeConfig = {
    savings: { emoji: '💰', label: 'Savings', color: 'text-success dark:text-emerald-400 bg-success/10 dark:bg-emerald-950/20' },
    debt: { emoji: '📉', label: 'Debt', color: 'text-danger dark:text-rose-400 bg-danger/10 dark:bg-rose-950/20' },
    sinking: { emoji: '🎯', label: 'Sinking', color: 'text-warning dark:text-amber-400 bg-warning/10 dark:bg-amber-950/20' },
  };

  const config = (goalTypeConfig as any)[goal.type] || goalTypeConfig.savings;

  return (
    <motion.div 
      whileHover={{ scale: 1.002, x: 2 }}
      className="card-professional p-2.5 px-3.5 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm rounded-xl border border-surface-200 dark:border-surface-300 bg-white dark:bg-surface-100"
      style={{ 
        borderLeft: `3px solid ${
          goal.type === 'savings' ? '#00C853' : goal.type === 'debt' ? '#FF5252' : '#eab308'
        }` 
      }}
    >
      {/* Left: emoji, title and deadline */}
      <div className="flex items-center gap-2.5 w-full sm:w-auto pl-0.5">
        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 shadow-sm", config.color)}>
          {config.emoji}
        </div>
        <div className="min-w-0 flex-1 sm:flex-initial">
          <h3 className="font-extrabold text-surface-900 dark:text-surface-900 text-[11px] sm:text-xs tracking-tight leading-none truncate">{goal.name}</h3>
          <span className="text-[8px] font-black uppercase tracking-wider text-surface-500 dark:text-surface-400 mt-1 leading-none origin-left scale-90 inline-block">
            {config.label} • Target {new Date(goal.deadline).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
          </span>
        </div>
      </div>

      {/* Center: Goals Progress block */}
      <div className="flex-1 w-full sm:w-auto min-w-0 px-1 sm:px-6 flex flex-col gap-1.5 text-left mt-2 sm:mt-0">
        <div className="flex justify-between items-baseline text-[9px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider leading-none">
          <span>Progress ({percentage.toFixed(0)}%)</span>
          <span className="tabular-nums text-surface-900 dark:text-surface-900 font-extrabold text-xs">
            {formatCurrency(goal.current, currency)} / {formatCurrency(goal.target, currency)}
          </span>
        </div>
        <div className="h-1 bg-surface-200/50 dark:bg-surface-200 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            className={cn("h-full rounded-full transition-all duration-300", 
              goal.type === 'savings' ? "bg-success dark:bg-emerald-500" : 
              goal.type === 'debt' ? "bg-danger dark:bg-rose-500" : "bg-warning dark:bg-amber-500"
            )}
          />
        </div>
        {remaining > 0 && (
          <p className="text-[8px] font-black uppercase text-surface-400 dark:text-surface-500 leading-none mt-1">
            {formatCurrency(remaining, currency)} remaining
          </p>
        )}
      </div>

      {/* Right: Quick actions (Contribute input, Delete action) */}
      <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-surface-200/50 dark:border-surface-300/10 sm:border-t-0 shrink-0 mt-2 sm:mt-0">
        <div className="flex items-center gap-2">
          {!isContributing ? (
            <button 
              onClick={() => setIsContributing(true)}
              className="py-1 px-2.5 bg-surface-200 hover:bg-surface-300 dark:bg-surface-800 dark:hover:bg-surface-700 border border-surface-300 dark:border-surface-700 text-surface-800 dark:text-surface-200 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
            >
              Contribute
            </button>
          ) : (
            <div className="flex items-center gap-1.5 animate-fadeIn">
              <input 
                type="number"
                placeholder="Amt"
                className="w-16 bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-700 rounded px-1.5 py-0.5 text-[10px] font-bold text-surface-900 dark:text-white focus:outline-none"
                value={contributionAmount}
                onChange={(e) => setContributionAmount(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onContribute(contributionAmount);
                    setIsContributing(false);
                    setContributionAmount('');
                  }
                }}
              />
              <button 
                onClick={() => {
                  onContribute(contributionAmount);
                  setIsContributing(false);
                  setContributionAmount('');
                }}
                className="p-1 bg-primary text-white rounded hover:bg-primary/90 cursor-pointer"
              >
                <Plus size={10} strokeWidth={3} />
              </button>
              <button 
                onClick={() => setIsContributing(false)}
                className="p-1 bg-surface-100 dark:bg-surface-800 text-surface-500 hover:bg-surface-200 dark:hover:bg-surface-700 rounded cursor-pointer"
              >
                <X size={10} />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button 
            onClick={onEdit} 
            className="p-1 px-1.5 text-surface-400 hover:text-primary hover:bg-primary/5 rounded-md transition-all shrink-0 cursor-pointer"
            title="Edit Goal"
          >
            <Pencil size={12} />
          </button>
          <div className="w-px h-5 bg-surface-200 dark:bg-surface-300/20" />
          <button 
            onClick={onDelete} 
            className="p-1 px-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-md transition-all shrink-0 cursor-pointer"
            title="Delete Goal"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function GoalModal({ onClose, onSave, goal }: any) {
  const [formData, setFormData] = useState({
    name: goal ? goal.name : '',
    target: goal ? goal.target.toString() : '',
    deadline: goal ? goal.deadline : new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    type: goal ? goal.type : 'savings',
    current: goal ? goal.current : 0,
    interestRate: (goal && goal.interestRate !== undefined) ? goal.interestRate.toString() : '',
    minPayment: (goal && goal.minPayment !== undefined) ? goal.minPayment.toString() : ''
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-surface-100 rounded-3xl p-8 w-full max-w-lg shadow-xl border border-surface-300"
      >
        <div className="flex items-center justify-between mb-8">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-surface-900 tracking-tight">{goal ? 'Edit Financial Goal' : 'Add Financial Goal'}</h2>
            <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">{goal ? 'Modify goal parameters' : 'Define strategy and targets'}</p>
          </div>
          <button onClick={onClose} className="p-2 transition-all text-surface-400 hover:text-surface-900">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ 
            ...formData, 
            target: Number(formData.target), 
            current: Number(formData.current),
            interestRate: formData.interestRate ? Number(formData.interestRate) : undefined,
            minPayment: formData.minPayment ? Number(formData.minPayment) : undefined
          });
          onClose();
        }} className="space-y-6">
          <div className="p-1 bg-surface-200 rounded-xl flex gap-1 border border-surface-300">
             {['savings', 'debt', 'sinking'].map(t => (
               <button
                 key={t}
                 type="button"
                 onClick={() => setFormData({...formData, type: t as any})}
                 className={cn(
                   "flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                   formData.type === t ? "bg-surface-100 text-surface-900 shadow-sm" : "text-surface-500 hover:text-surface-900"
                 )}
               >
                 {t}
               </button>
             ))}
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Goal Description</label>
              <input 
                required
                className="input-standard"
                placeholder="e.g. Emergency Fund, New Car"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Current Progress</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-bold">$</span>
                  <input 
                    required
                    type="number"
                    className="input-standard pl-10"
                    placeholder="0.00"
                    value={formData.current}
                    onChange={(e) => setFormData({...formData, current: Number(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Target Amount</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-bold">$</span>
                  <input 
                    required
                    type="number"
                    className="input-standard p-4 pl-10"
                    placeholder="0.00"
                    value={formData.target}
                    onChange={(e) => setFormData({...formData, target: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Deadline Date</label>
              <input 
                required
                type="date"
                className="input-standard"
                value={formData.deadline}
                onChange={(e) => setFormData({...formData, deadline: e.target.value})}
              />
            </div>

            {formData.type === 'debt' && (
              <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Interest Rate (%)</label>
                  <input 
                    type="number"
                    step="0.01"
                    className="input-standard"
                    placeholder="0.0"
                    value={formData.interestRate}
                    onChange={(e) => setFormData({...formData, interestRate: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Min. Payment</label>
                  <input 
                    type="number"
                    step="0.01"
                    className="input-standard"
                    placeholder="0.00"
                    value={formData.minPayment}
                    onChange={(e) => setFormData({...formData, minPayment: e.target.value})}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4">
             <button type="submit" className="btn-primary w-full py-4 text-sm">{goal ? 'Save Goal Modifications' : 'Create Goal Milestone'}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function X({ size, className }: any) { return <Plus size={size} className={cn("rotate-45", className)} />; }
