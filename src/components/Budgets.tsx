import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, Edit2, Check, X, Filter, Plus } from 'lucide-react';
import { Category } from '../types';

export function Budgets() {
  const { transactions, categories, settings, updateCategory } = useApp();
  const [viewMode, setViewMode] = useState<'monthly' | 'annual'>('monthly');
  const [showAll, setShowAll] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState('');
  const [targetBudgetVal, setTargetBudgetVal] = useState('0');
  
  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const currentYearStr = new Date().getFullYear().toString();
  
  const budgetData = categories
    .filter(c => c.name !== 'Income')
    .map(cat => {
      const spent = transactions
        .filter(t => {
          const isCorrectDate = viewMode === 'monthly' 
            ? t.date.startsWith(currentMonthStr) 
            : t.date.startsWith(currentYearStr);
          return isCorrectDate && t.category === cat.name && t.type === 'expense';
        })
        .reduce((sum, t) => sum + t.amount, 0);
      
      const budget = viewMode === 'monthly' ? cat.budget : cat.budget * 12;
      const progress = budget > 0 ? (spent / budget) * 100 : (spent > 0 ? 100 : 0);
      
      return { ...cat, spent, budget, progress };
    })
    .filter(cat => showAll || cat.spent > 0 || cat.budget > 0);

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditValue(cat.budget.toString());
  };

  const handleSaveEdit = (id: string) => {
    updateCategory(id, { budget: Number(editValue) });
    setEditingId(null);
  };

  const overallSpent = budgetData.reduce((sum, c) => sum + c.spent, 0);
  const overallBudget = budgetData.reduce((sum, c) => sum + c.budget, 0);
  const overallProgress = overallBudget > 0 ? (overallSpent / overallBudget) * 100 : 0;

  return (
    <div id="budgets-view" className="space-y-4 md:space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 card-professional">
        <div className="space-y-4 flex-1">
          <div className="space-y-1">
            <h2 className="text-3xl font-bold text-surface-900 tracking-tight">Financial Budgets</h2>
          </div>
          <div className="flex items-center gap-4">
             <div className={cn(
               "px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border",
               overallProgress > 100 ? "bg-danger/10 text-danger border-danger/20" : "bg-success/10 text-success border-success/20"
             )}>
                {overallProgress > 100 ? 'Limit Exceeded' : 'Under Control'}
             </div>
             <p className="text-[11px] font-bold text-surface-500 uppercase tracking-wider">
               Total Burn: <span className="text-surface-900">{formatCurrency(overallSpent, settings.currency)}</span> <span className="text-surface-300 mx-1">/</span> {formatCurrency(overallBudget, settings.currency)}
             </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button 
            onClick={() => setShowAll(!showAll)}
            className={cn(
              "px-4 py-2 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider",
              showAll ? "bg-surface-900 text-surface-50 border-surface-900" : "bg-surface-100 text-surface-600 border-surface-300 hover:bg-surface-200"
            )}
          >
            <Filter size={14} />
            {showAll ? 'Active Constraints' : 'Full Architecture'}
          </button>

          <div className="flex p-1 bg-surface-200 rounded-xl border border-surface-300">
            <button 
              onClick={() => setViewMode('monthly')}
              className={cn(
                "px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                viewMode === 'monthly' ? "bg-surface-100 text-surface-900 shadow-sm" : "text-surface-500 hover:text-surface-900"
              )}
            >
              Monthly
            </button>
            <button 
              onClick={() => setViewMode('annual')}
              className={cn(
                "px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                viewMode === 'annual' ? "bg-surface-100 text-surface-900 shadow-sm" : "text-surface-500 hover:text-surface-900"
              )}
            >
              Annual
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 w-full">
        {budgetData.length === 0 ? (
          <div className="py-20 text-center space-y-4 bg-surface-200 dark:bg-surface-800/35 rounded-3xl border border-dashed border-surface-300 dark:border-surface-750">
             <div className="w-16 h-16 bg-surface-100 dark:bg-surface-850 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Edit2 size={24} className="text-surface-300 dark:text-surface-600" />
             </div>
             <div>
                <p className="font-bold text-surface-900 dark:text-surface-100 text-xl tracking-tight">No Budgets Defined</p>
                <p className="text-sm text-surface-500 max-w-sm mx-auto mt-1 font-medium">Configure category spending limits to track and optimize your financial flow.</p>
             </div>
          </div>
        ) : (
          budgetData.map((cat) => (
            <div 
              key={cat.id} 
              id={`budget-card-${cat.id}`} 
              className="card-professional p-2.5 px-3.5 hover:shadow-md transition-all group flex items-center justify-between gap-3 text-xs shadow-sm rounded-xl border border-surface-200 dark:border-surface-300 bg-white dark:bg-surface-100" 
              style={{ borderLeft: `3px solid ${cat.color}` }}
            >
              {/* Left: Indicator Category name and Essentiality badge */}
              <div className="flex items-center gap-2.5 shrink-0 min-w-0">
                <div 
                  className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105" 
                  style={{ backgroundColor: cat.color }}
                >
                  <TrendingUp size={13} />
                </div>
                <div className="space-y-0.5 truncate max-w-[100px] xs:max-w-[120px] sm:max-w-xs">
                  <h3 className="font-extrabold text-surface-900 dark:text-surface-900 text-[11px] sm:text-xs tracking-tight leading-none truncate">
                    {cat.name}
                  </h3>
                  <span className={cn(
                    "text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border inline-block leading-none scale-90 origin-left",
                    cat.isEssential 
                      ? "bg-surface-900 text-surface-50 border-surface-900 dark:bg-surface-800 dark:text-surface-100 dark:border-surface-700" 
                      : "bg-surface-100 dark:bg-surface-200 text-surface-500 dark:text-surface-600 border-surface-300 dark:border-surface-300"
                  )}>
                    {cat.isEssential ? 'Fixed' : 'Variable'}
                  </span>
                </div>
              </div>

              {/* Center: Progress & Spent Indicators (hidden on mobile, shown on tablet/desktop) */}
              <div className="flex-1 min-w-0 mx-2 hidden sm:flex flex-col gap-1.5">
                <div className="flex justify-between items-baseline">
                  <span className="text-surface-500 dark:text-surface-400 font-bold text-[9px] uppercase tracking-wider leading-none">
                    Spent: <span className="text-surface-900 dark:text-surface-900 font-extrabold">{formatCurrency(cat.spent, settings.currency)}</span>
                  </span>
                  <span className={cn(
                    "font-black text-[9px] tabular-nums leading-none",
                    cat.progress >= 90 ? "text-rose-600 dark:text-rose-400" : cat.progress >= 70 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                  )}>
                    {cat.progress.toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 bg-surface-200/50 dark:bg-surface-200 rounded-full overflow-hidden relative">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(cat.progress, 100)}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className={cn(
                      "h-full rounded-full transition-all duration-300 bg-gradient-to-r", 
                      cat.progress >= 90 ? "from-rose-500 to-rose-600" : 
                      cat.progress >= 70 ? "from-amber-400 to-amber-500" : 
                      "from-emerald-400 to-emerald-500"
                    )}
                  />
                </div>
              </div>

              {/* Mobile visual simplified budget progress bar (only displays on smaller screens under sm) */}
              <div className="sm:hidden flex flex-col items-end justify-center shrink-0 min-w-[55px]">
                <span className={cn(
                  "font-black text-[9px] tabular-nums px-1.5 py-0.5 rounded border leading-none",
                  cat.progress >= 90 
                    ? "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400 dark:border-rose-500/10" 
                    : cat.progress >= 70 
                      ? "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400 dark:border-amber-500/10" 
                      : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/10"
                )}>
                  {cat.progress.toFixed(0)}%
                </span>
                <span className="text-[8px] font-black text-surface-400 dark:text-surface-500 uppercase mt-0.5 tracking-wider">
                  Spent
                </span>
              </div>

              {/* Right Side: Budget Allowance, edit triggers, over/available tags */}
              <div className="flex items-center gap-2.5 shrink-0 text-right">
                <div>
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-1 bg-surface-100 dark:bg-surface-200 p-1 rounded-lg border border-surface-300 dark:border-surface-300">
                      <input 
                        type="number"
                        className="w-14 bg-transparent border-none p-0 text-right text-[11px] font-bold text-surface-900 dark:text-surface-900 focus:ring-0 outline-none"
                        value={editValue}
                        autoFocus
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(cat.id)}
                      />
                      <button onClick={() => handleSaveEdit(cat.id)} className="p-1 bg-primary text-white rounded-md shadow-xs hover:bg-primary/90">
                        <Check size={12} />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleStartEdit(cat as any)}
                      className="group/edit text-right flex flex-col items-end cursor-pointer"
                    >
                      <p className="text-[8px] font-black text-surface-400 dark:text-surface-500 uppercase tracking-widest flex items-center justify-end gap-0.5 mb-0.5 group-hover/edit:text-primary transition-colors">
                        Budget <Edit2 size={8} />
                      </p>
                      <p className="text-xs sm:text-[13px] font-black text-surface-900 dark:text-surface-900 tabular-nums tracking-tight">
                        {formatCurrency(cat.budget, settings.currency)}
                      </p>
                    </button>
                  )}
                </div>

                {/* Over / Available indicators for larger viewports */}
                <div className="hidden md:block pl-3 border-l border-surface-200/50 dark:border-surface-300 min-w-[125px] text-left">
                  {cat.spent > cat.budget && cat.budget > 0 ? (
                    <div className="flex items-center gap-1.5 text-danger font-black">
                       <X size={10} strokeWidth={3} />
                       <div className="space-y-0.5">
                         <p className="text-[8px] uppercase tracking-wider text-surface-400 dark:text-surface-500">Over Budget</p>
                         <p className="text-[10px] tabular-nums text-danger/90 dark:text-danger/80 whitespace-nowrap">{formatCurrency(cat.spent - cat.budget, settings.currency)}</p>
                       </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-success font-black">
                       <Check size={10} strokeWidth={3} />
                       <div className="space-y-0.5">
                         <p className="text-[8px] uppercase tracking-wider text-surface-400 dark:text-surface-500">Available</p>
                         <p className="text-[10px] tabular-nums text-success/90 dark:text-success/80 whitespace-nowrap">
                           {cat.budget > 0 ? formatCurrency(cat.budget - cat.spent, settings.currency) : 'Unlimited'}
                         </p>
                       </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-budget-trigger"
        onClick={() => {
          if (categories.length > 0) {
            setTargetCategoryId(categories[0].id);
            setTargetBudgetVal(categories[0].budget.toString());
          }
          setIsModalOpen(true);
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Set Budget Envelopes"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* Budget Limit Setup Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-surface-50 max-w-sm w-full p-8 rounded-3xl shadow-2xl border border-surface-300 z-10 space-y-6 card-professional animate-fade-in"
            >
              <div>
                <h3 className="font-extrabold text-2xl text-surface-900 tracking-tight">Configure Limits</h3>
                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mt-1">Adjust Category Envelopes Quickly</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-surface-400">Target Category</label>
                  <select 
                    className="input-standard h-11 text-sm font-bold bg-white"
                    value={targetCategoryId}
                    onChange={(e) => {
                      setTargetCategoryId(e.target.value);
                      const cat = categories.find(c => c.id === e.target.value);
                      if (cat) setTargetBudgetVal(cat.budget.toString());
                    }}
                  >
                    {categories.filter(c => c.name !== 'Income').map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-surface-400">Monthly Limit ({settings.currency})</label>
                  <input 
                    type="number" 
                    placeholder="Enter budget allowance"
                    className="input-standard h-11 font-mono text-sm font-bold"
                    value={targetBudgetVal}
                    onChange={(e) => setTargetBudgetVal(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center gap-3 border-t border-surface-200">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="btn-secondary flex-1 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    if (targetCategoryId) {
                      updateCategory(targetCategoryId, { budget: parseFloat(targetBudgetVal) || 0 });
                    }
                    setIsModalOpen(false);
                  }}
                  className="btn-primary flex-1 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  Save Limit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
