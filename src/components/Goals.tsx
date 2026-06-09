import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { Target, Calendar, Plus, MoreHorizontal, TrendingUp, Wallet, Landmark, GraduationCap, Home, Car, CreditCard, Receipt, Briefcase, PlusCircle, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';

export function Goals() {
  const { goals, settings, addGoal, updateGoal, deleteGoal } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);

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
        onClick={() => setIsModalOpen(true)}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Add Savings Goal"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.map((goal) => (
          <GoalCard 
            key={goal.id} 
            goal={goal} 
            currency={settings.currency} 
            onContribute={(amt: number) => handleUpdateProgress(goal.id, amt)}
            onDelete={() => deleteGoal(goal.id)}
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
          onClose={() => setIsModalOpen(false)} 
          onSave={addGoal}
        />
      )}
    </div>
  );
}

function GoalCard({ goal, currency, onContribute, onDelete }: any) {
  const percentage = Math.min((goal.current / goal.target) * 100, 100);
  const remaining = Math.max(goal.target - goal.current, 0);
  const [isContributing, setIsContributing] = useState(false);
  const [contributionAmount, setContributionAmount] = useState('');

  return (
    <div className="card-professional !p-8 transition-all hover:shadow-xl group">
      <div className="flex items-start justify-between mb-8">
        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm transition-transform group-hover:scale-105", 
          goal.type === 'savings' ? "bg-success/10 text-success" : 
          goal.type === 'debt' ? "bg-danger/10 text-danger" : "bg-warning/10 text-warning"
        )}>
          {goal.type === 'savings' ? '💰' : goal.type === 'debt' ? '📉' : '🎯'}
        </div>
        <button onClick={onDelete} className="p-2 text-surface-300 hover:text-danger hover:bg-danger/5 rounded-lg transition-all opacity-0 group-hover:opacity-100">
          <Trash2 size={16} />
        </button>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-surface-900 mb-1 tracking-tight">{goal.name}</h3>
          <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">
            Target: {formatCurrency(goal.target, currency)} • {new Date(goal.deadline).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div className="flex flex-col">
              <p className="text-[9px] font-bold text-surface-400 uppercase tracking-wider mb-0.5">Current Balance</p>
              <span className="text-3xl font-bold text-surface-900 tabular-nums tracking-tight">
                {formatCurrency(goal.current, currency)}
              </span>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-bold text-surface-400 uppercase tracking-wider mb-0.5">
                {percentage.toFixed(0)}% Complete
              </p>
              <p className="text-sm font-bold text-surface-500 tabular-nums">
                {formatCurrency(remaining, currency)} to go
              </p>
            </div>
          </div>
          <div className="h-3 bg-surface-200 rounded-full overflow-hidden border border-surface-300/50">
             <motion.div 
               initial={{ width: 0 }}
               animate={{ width: `${percentage}%` }}
               className={cn("h-full rounded-full transition-all duration-500 shadow-inner", 
                 goal.type === 'savings' ? "bg-success" : 
                 goal.type === 'debt' ? "bg-danger" : "bg-warning"
               )}
               transition={{ duration: 1, ease: "easeOut" }}
             />
          </div>
        </div>

        <div className="pt-6 border-t border-surface-200">
          {!isContributing ? (
            <button 
              onClick={() => setIsContributing(true)}
              className="w-full py-2.5 bg-surface-200 font-bold text-[10px] text-surface-500 uppercase tracking-wider rounded-xl hover:bg-surface-900 hover:text-surface-50 transition-all border border-surface-300"
            >
              Add Contribution
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input 
                type="number"
                placeholder="Amount"
                className="flex-1 input-standard py-2 text-xs"
                value={contributionAmount}
                onChange={(e) => setContributionAmount(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                   if(e.key === 'Enter') {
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
                className="p-2 bg-primary text-white rounded-lg shadow-sm hover:bg-primary/90"
              >
                <Plus size={16} strokeWidth={3} />
              </button>
              <button 
                onClick={() => setIsContributing(false)}
                className="p-2 bg-surface-100 text-surface-500 rounded-lg hover:bg-surface-200"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function GoalModal({ onClose, onSave }: any) {
  const [formData, setFormData] = useState({
    name: '',
    target: '',
    deadline: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    type: 'savings',
    current: 0,
    interestRate: '',
    minPayment: ''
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
            <h2 className="text-2xl font-bold text-surface-900 tracking-tight">Add Financial Goal</h2>
            <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">Define strategy and targets</p>
          </div>
          <button onClick={onClose} className="p-2 transition-all text-surface-400 hover:text-surface-900">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...formData, target: Number(formData.target), contributions: [] });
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
                <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Target Amount</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-bold">$</span>
                  <input 
                    required
                    type="number"
                    className="input-standard pl-10"
                    placeholder="0.00"
                    value={formData.target}
                    onChange={(e) => setFormData({...formData, target: e.target.value})}
                  />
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
            </div>

            {formData.type === 'debt' && (
              <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Interest Rate (%)</label>
                  <input 
                    type="number"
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
             <button type="submit" className="btn-primary w-full py-4 text-sm">Create Goal Milestone</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function X({ size, className }: any) { return <Plus size={size} className={cn("rotate-45", className)} />; }
