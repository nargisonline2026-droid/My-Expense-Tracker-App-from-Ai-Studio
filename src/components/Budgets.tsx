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
            <h2 className="text-3xl font-bold text-surface-900 tracking-tight">Financial Constraints</h2>
            <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Analysis of categorized spending relative to defined operational limits</p>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgetData.length === 0 ? (
          <div className="col-span-full py-20 text-center space-y-4 bg-surface-200 rounded-3xl border border-dashed border-surface-300">
             <div className="w-16 h-16 bg-surface-100 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Edit2 size={24} className="text-surface-300" />
             </div>
             <div>
                <p className="font-bold text-surface-900 text-xl tracking-tight">No Budgets Defined</p>
                <p className="text-sm text-surface-500 max-w-sm mx-auto mt-1 font-medium">Configure category spending limits to track and optimize your financial flow.</p>
             </div>
          </div>
        ) : (
          budgetData.map((cat) => (
            <div key={cat.id} id={`budget-card-${cat.id}`} className="card-professional p-4 sm:p-6 md:!p-8 transition-all hover:shadow-xl group" style={{ borderTop: `4px solid ${cat.color}` }}>
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-xl text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105" style={{ backgroundColor: cat.color }}>
                     <TrendingUp size={24} />
                   </div>
                   <div className="space-y-1">
                     <h3 className="font-bold text-surface-900 text-lg tracking-tight leading-none">{cat.name}</h3>
                     <span className={cn(
                       "text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border",
                       cat.isEssential 
                         ? "bg-surface-900 text-surface-50 border-surface-900" 
                         : "bg-surface-200 text-surface-500 border-surface-300"
                     )}>
                       {cat.isEssential ? 'Fixed' : 'Variable'}
                     </span>
                   </div>
                </div>
                
                <div className="text-right">
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-2 bg-surface-200 p-1.5 rounded-lg border border-surface-300">
                      <input 
                        type="number"
                        className="w-20 bg-transparent border-none p-0 text-right text-xs font-bold text-surface-900 focus:ring-0 outline-none"
                        value={editValue}
                        autoFocus
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(cat.id)}
                      />
                      <button onClick={() => handleSaveEdit(cat.id)} className="p-1.5 bg-primary text-white rounded-md shadow-sm hover:bg-primary/90">
                        <Check size={14} />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleStartEdit(cat as any)}
                      className="group/edit text-right"
                    >
                      <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider flex items-center justify-end gap-1 mb-1 group-hover/edit:text-primary">
                        Budget <Edit2 size={8} />
                      </p>
                      <p className="text-lg font-bold text-surface-900 tabular-nums tracking-tight">
                        {formatCurrency(cat.budget, settings.currency)}
                      </p>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">Actually Spent</p>
                    <p className="text-2xl font-bold text-surface-900 tabular-nums tracking-tight">
                      {formatCurrency(cat.spent, settings.currency)}
                    </p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border",
                      cat.progress >= 90 
                        ? "bg-rose-500/10 text-rose-600 border-rose-500/20" 
                        : cat.progress >= 70 
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20" 
                          : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                    )}>
                      {cat.progress.toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="h-2.5 bg-surface-200/50 rounded-full overflow-hidden relative border border-surface-100">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(cat.progress, 100)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={cn(
                      "h-full rounded-full transition-all duration-500 bg-gradient-to-r", 
                      cat.progress >= 90 ? "from-rose-500 via-rose-600 to-rose-700" : 
                      cat.progress >= 70 ? "from-amber-400 via-amber-500 to-amber-600" : 
                      "from-emerald-400 via-emerald-500 to-emerald-600"
                    )}
                  />
                </div>
                
                <div className="pt-4 border-t border-surface-100">
                   {cat.spent > cat.budget && cat.budget > 0 ? (
                     <div className="flex items-center gap-2 text-danger">
                        <X size={12} strokeWidth={3} />
                        <p className="text-[10px] font-bold uppercase tracking-wider">Over by {formatCurrency(cat.spent - cat.budget, settings.currency)}</p>
                     </div>
                   ) : (
                     <div className="flex items-center gap-2 text-success">
                        <Check size={12} strokeWidth={3} />
                        <p className="text-[10px] font-bold uppercase tracking-wider">
                          {cat.budget > 0 ? `${formatCurrency(cat.budget - cat.spent, settings.currency)} Available` : 'Limit Undefined'}
                        </p>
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
