import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { motion } from 'motion/react';
import { Target, Calendar, Plus, MoreHorizontal, TrendingUp, Wallet, Landmark, GraduationCap, Home, Car, CreditCard, Receipt, Briefcase, PlusCircle, Trash2, Pencil } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ConfirmModal } from './ConfirmModal';

export function Goals() {
  const { goals, settings, addGoal, updateGoal, deleteGoal } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<string | null>(null);

  const handleUpdateProgress = (id: string, amount: number) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    const newCurrent = goal.current + Number(amount);
    updateGoal(id, { 
      current: newCurrent,
      contributions: [...(goal.contributions || []), {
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
    <div id="goals-view" className="pb-12 bg-surface-50 min-h-screen relative overflow-hidden -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8">
      {/* Blue Header Section */}
      <div className="bg-[#386df6] px-6 pt-12 pb-24 rounded-b-[40px] text-white">
        <div className="flex items-center justify-between mb-2">
           <button className="text-white hover:text-white/80 p-2 -ml-2 transition-colors">
              <div className="w-5 h-5" />
           </button>
           <h2 className="text-xl font-bold tracking-wide">Goals</h2>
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
              <h3 className="font-bold text-slate-900 text-sm mb-1">Target Projections</h3>
              <p className="text-[11px] font-medium text-slate-400">Tracking progress toward defined objectives</p>
           </div>
           <div className="flex items-center justify-center w-12 h-12 bg-blue-50 text-[#386df6] rounded-2xl font-black text-lg">
              {goals.length}
           </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:gap-3 px-4 sm:px-6 max-w-2xl mx-auto mt-4 pb-20">
        {goals.map((goal) => (
          <GoalCard 
            key={goal.id} 
            goal={goal} 
            currency={settings.currency} 
            onContribute={(amt: number) => handleUpdateProgress(goal.id, amt)}
            onDelete={() => {
              setGoalToDelete(goal.id);
              setIsDeleteModalOpen(true);
            }}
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

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-goals-trigger"
        onClick={() => {
          setEditingGoal(null);
          setIsModalOpen(true);
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-[#386df6] text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(56, 109, 246, 0.4)` }}
        title="Add Savings Goal"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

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
          onDelete={editingGoal ? () => {
            setGoalToDelete(editingGoal.id);
            setIsDeleteModalOpen(true);
          } : undefined}
        />
      )}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Goal"
        message="Are you sure you want to delete this goal milestone? This action cannot be undone."
        onConfirm={() => {
          if (goalToDelete) {
            deleteGoal(goalToDelete);
            setIsModalOpen(false);
            setEditingGoal(null);
          }
          setIsDeleteModalOpen(false);
          setGoalToDelete(null);
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setGoalToDelete(null);
        }}
      />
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
    <div 
      onClick={onEdit}
      className="group p-3 sm:p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden"
    >
      <div className="flex items-start sm:items-center gap-4 w-full">
         {/* Left: emoji */}
         <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 shadow-sm mt-1 sm:mt-0", config.color)}>
            {config.emoji}
         </div>

         {/* Center: Info & Progress */}
         <div className="flex-1 min-w-0">
            <h3 className="font-bold text-slate-900 text-[15px] tracking-tight leading-tight mb-1 truncate">{goal.name}</h3>
            <div className="flex items-center justify-between mb-2">
               <span className="text-[11px] font-medium text-slate-400">
                  {formatCurrency(goal.current, currency)} from {formatCurrency(goal.target, currency)}
               </span>
               <span className="text-[11px] font-bold text-blue-600">{percentage.toFixed(0)}%</span>
            </div>
            
            <div className="h-[3px] bg-slate-100 rounded-full overflow-hidden w-full max-w-[200px]">
               <motion.div 
                 initial={{ width: 0 }}
                 animate={{ width: `${percentage}%` }}
                 className={cn("h-full rounded-full transition-all duration-300", 
                   goal.type === 'savings' ? "bg-emerald-500" : 
                   goal.type === 'debt' ? "bg-rose-500" : "bg-amber-500"
                 )}
               />
            </div>
         </div>
         
         {/* Right: Quick actions (Contribute input, Delete action) */}
         <div className="flex flex-col items-end shrink-0">
            {!isContributing ? (
              <button 
                onClick={(e) => { e.stopPropagation(); setIsContributing(true); }}
                className="py-1.5 px-3 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
              >
                + Add
              </button>
            ) : (
              <div className="flex items-center gap-1.5 animate-fadeIn" onClick={(e) => e.stopPropagation()}>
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
      </div>
    </div>
  );
}

function GoalModal({ onClose, onSave, onDelete, goal }: any) {
  const { settings } = useApp();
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
        className="bg-white dark:bg-surface-900 rounded-[24px] p-5 sm:p-6 w-full max-w-lg shadow-2xl border border-surface-200 dark:border-surface-800 max-h-[90vh] overflow-y-auto"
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
          const goalData: any = { 
            ...formData, 
            target: Number(formData.target), 
            current: Number(formData.current)
          };
          if (formData.interestRate) {
            goalData.interestRate = Number(formData.interestRate);
          } else {
            delete goalData.interestRate;
          }
          if (formData.minPayment) {
            goalData.minPayment = Number(formData.minPayment);
          } else {
            delete goalData.minPayment;
          }
          
          onSave(goalData);
          onClose();
        }} className="space-y-6">
          <div className="flex p-1 bg-surface-100 dark:bg-surface-800 rounded-[14px] border border-surface-200 dark:border-surface-700/50 w-full shrink-0">
             {['savings', 'debt', 'sinking'].map(t => {
               let colorClasses = "";
               if (t === 'savings') {
                 colorClasses = formData.type === 'savings' 
                   ? "bg-[#087b50] text-white shadow-sm" 
                   : "bg-[#e5f5ef] dark:bg-[#087b50]/20 text-[#087b50] dark:text-[#20c997] hover:bg-[#d1efe4] dark:hover:bg-[#087b50]/40";
               } else if (t === 'debt') {
                 colorClasses = formData.type === 'debt' 
                   ? "bg-[#931539] text-white shadow-sm" 
                   : "bg-[#fbe8ec] dark:bg-[#931539]/20 text-[#931539] dark:text-[#ff4d79] hover:bg-[#f6d1da] dark:hover:bg-[#931539]/40";
               } else if (t === 'sinking') {
                 colorClasses = formData.type === 'sinking' 
                   ? "bg-[#d97706] text-white shadow-sm" 
                   : "bg-[#fef3c7] dark:bg-[#d97706]/20 text-[#d97706] dark:text-[#fbbf24] hover:bg-[#fde68a] dark:hover:bg-[#d97706]/40";
               }

               return (
                 <button
                   key={t}
                   type="button"
                   onClick={() => setFormData({...formData, type: t as any})}
                   className={cn(
                     "flex-1 px-2 sm:px-4 py-2.5 rounded-[10px] text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5",
                     colorClasses
                   )}
                 >
                   {t}
                 </button>
               );
             })}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-surface-500 uppercase tracking-wider ml-1">Current Progress</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-medium pointer-events-none">{getCurrencySymbol(settings.currency)}</span>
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
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-medium pointer-events-none">{getCurrencySymbol(settings.currency)}</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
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

          <div className="pt-4 flex flex-col gap-3">
             {onDelete && (
               <button type="button" onClick={onDelete} className="btn-secondary w-full py-4 text-sm !bg-rose-50 !text-rose-600 !border-rose-200 hover:!bg-rose-100">
                 Delete Goal
               </button>
             )}
             <button type="submit" className="btn-primary w-full py-4 text-sm">{goal ? 'Update Goal Milestone' : 'Create Goal Milestone'}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function X({ size, className }: any) { return <Plus size={size} className={cn("rotate-45", className)} />; }
