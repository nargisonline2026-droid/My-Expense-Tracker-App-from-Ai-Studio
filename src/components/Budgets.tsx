import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, Edit2, Check, X, Filter, Plus, ChevronDown, AlertCircle, Sparkles } from 'lucide-react';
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
  const [isSelectOpen, setIsSelectOpen] = useState(false);
  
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
              onClick={() => {
                setTargetCategoryId(cat.id);
                setTargetBudgetVal(cat.budget.toString());
                setIsModalOpen(true);
              }}
              className="card-professional p-2.5 px-3.5 hover:shadow-md transition-all group flex items-center justify-between gap-3 text-xs shadow-sm rounded-xl border border-surface-200 dark:border-surface-300 bg-white dark:bg-surface-100 cursor-pointer" 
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
                  <div className="text-right flex flex-col items-end">
                    <p className="text-[8px] font-black text-surface-400 dark:text-surface-500 uppercase tracking-widest mb-0.5">
                      Budget
                    </p>
                    <p className="text-xs sm:text-[13px] font-black text-surface-900 dark:text-surface-900 tabular-nums tracking-tight">
                      {formatCurrency(cat.budget, settings.currency)}
                    </p>
                  </div>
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
        {isModalOpen && (() => {
          const selectedCategoryObj = categories.find(c => c.id === targetCategoryId);
          const selectedCategorySpent = selectedCategoryObj ? transactions
            .filter(t => {
              const isCorrectDate = viewMode === 'monthly' 
                ? t.date.startsWith(currentMonthStr) 
                : t.date.startsWith(currentYearStr);
              return isCorrectDate && t.category === selectedCategoryObj.name && t.type === 'expense';
            })
            .reduce((sum, t) => sum + t.amount, 0) : 0;

          const proposedBudget = parseFloat(targetBudgetVal) || 0;
          const proposedProgress = proposedBudget > 0 ? (selectedCategorySpent / proposedBudget) * 100 : 0;
          const isOverProposed = proposedBudget > 0 && selectedCategorySpent > proposedBudget;

          return (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setIsModalOpen(false);
                  setIsSelectOpen(false);
                }}
                className="absolute inset-0 cursor-default"
              />
              
              <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 15 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 15 }}
                transition={{ type: "spring", damping: 25, stiffness: 350 }}
                className="relative bg-white dark:bg-[#111622] max-w-md w-full p-4 sm:p-5 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-10 space-y-3.5 card-professional animate-fade-in overflow-hidden"
              >
                {/* Modal Title */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/60 font-sans">
                  <div>
                    <h3 className="font-extrabold text-lg text-black dark:text-white tracking-tight leading-none">
                      Configure Limits
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-semibold">
                      Adjust your category pocket boundaries
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }} 
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
                    aria-label="Close modal"
                  >
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>

                <div className="space-y-3.5 font-sans text-left">
                  {/* Custom Target Category Select Dropdown */}
                  <div className="space-y-1 relative">
                    <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-slate-350 block">
                      Target Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsSelectOpen(!isSelectOpen)}
                      className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-[#161d2a] border border-slate-250 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-black dark:text-white shadow-sm hover:border-primary dark:hover:border-primary/80 focus:outline-none transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-3.5 h-3.5 rounded-full inline-block shrink-0 ring-2 ring-white dark:ring-slate-900/40" 
                          style={{ backgroundColor: selectedCategoryObj?.color || '#3b82f6' }}
                        />
                        <span className="font-black text-black dark:text-white text-xs sm:text-sm leading-none">
                          {selectedCategoryObj?.name || 'Select Category'}
                        </span>
                        {selectedCategoryObj?.isEssential && (
                          <span className="text-[9px] font-extrabold uppercase tracking-wider bg-slate-950 text-white dark:bg-slate-800 dark:text-slate-200 px-1.5 py-0.5 rounded leading-none scale-90 origin-left">
                            Fixed
                          </span>
                        )}
                      </div>
                      <ChevronDown size={14} className={cn("text-slate-550 transition-transform", isSelectOpen && "rotate-180")} />
                    </button>

                    <AnimatePresence>
                      {isSelectOpen && (
                        <>
                          <div className="fixed inset-0 z-[121]" onClick={() => setIsSelectOpen(false)} />
                          <motion.div 
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            className="absolute z-[122] left-0 right-0 mt-1 bg-white dark:bg-[#1d2736] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-h-48 overflow-y-auto p-1.5 space-y-1 custom-scrollbar"
                          >
                            {categories.filter(c => c.name !== 'Income').map(c => {
                              const isSelected = c.id === targetCategoryId;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    setTargetCategoryId(c.id);
                                    setTargetBudgetVal(c.budget.toString());
                                    setIsSelectOpen(false);
                                  }}
                                  className={cn(
                                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer border select-none",
                                    isSelected 
                                      ? "bg-primary/5 text-primary border-primary/20 font-bold" 
                                      : "text-slate-700 dark:text-slate-200 border-transparent hover:bg-slate-50 dark:hover:bg-[#283549] hover:border-slate-100"
                                  )}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                                    <span className="font-extrabold text-black dark:text-white">{c.name}</span>
                                    {c.isEssential && (
                                      <span className="text-[8px] font-extrabold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1 py-0.5 rounded leading-none">Fixed</span>
                                    )}
                                  </div>
                                  <span className="font-mono text-xs text-slate-555 dark:text-slate-400 font-bold">
                                    {formatCurrency(c.budget, settings.currency)}
                                  </span>
                                </button>
                              );
                            })}
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Realtime Envelope Live-Preview Card */}
                  {selectedCategoryObj && (
                    <div className="p-3 sm:p-3.5 rounded-xl border bg-slate-50/70 dark:bg-[#161d2a] border-slate-200/60 dark:border-slate-850/70 space-y-2.5 shadow-none animate-fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-slate-450 dark:text-slate-500 tracking-wider">
                          Real-Time Outlook
                        </span>
                        <span className={cn(
                          "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md tracking-wide leading-none",
                          isOverProposed 
                            ? "bg-rose-500/10 text-rose-600 dark:text-rose-400" 
                            : proposedBudget > 0 
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                              : "bg-slate-100 text-slate-550 dark:bg-slate-800/80 dark:text-slate-400"
                        )}>
                          {isOverProposed ? 'Requires Attention' : proposedBudget > 0 ? 'Safe Limit' : 'Unlimited'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 border-b border-slate-200/30 dark:border-slate-850/30 pb-2">
                        <div 
                          className="w-7.5 h-7.5 rounded-lg flex items-center justify-center font-bold text-white shadow-sm shrink-0"
                          style={{ backgroundColor: selectedCategoryObj.color }}
                        >
                          <TrendingUp size={14} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-xs text-black dark:text-white leading-tight truncate">
                            {selectedCategoryObj.name}
                          </h4>
                          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                            Spent this month / Proposed envelope boundary
                          </p>
                        </div>
                      </div>

                      {/* Real-time bar indicators style */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-baseline text-xs font-semibold text-slate-700 dark:text-slate-350 font-sans">
                          <span>
                            Spent: <span className="text-black dark:text-white font-black">{formatCurrency(selectedCategorySpent, settings.currency)}</span>
                          </span>
                          {proposedBudget > 0 && (
                            <span>
                              Limit: <span className="text-black dark:text-white font-black">{formatCurrency(proposedBudget, settings.currency)}</span>
                            </span>
                          )}
                        </div>

                        {/* Real-time slider bar */}
                        <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden relative">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(proposedProgress, 100)}%` }}
                            transition={{ duration: 0.3 }}
                            className={cn(
                              "h-full rounded-full bg-gradient-to-r transition-colors duration-300", 
                              isOverProposed ? "from-rose-500 to-rose-600" : 
                              proposedProgress >= 75 ? "from-amber-400 to-amber-500" : 
                              "from-emerald-400 to-emerald-500"
                            )}
                          />
                        </div>

                        {/* Analysis descriptive tip */}
                        {(isOverProposed || proposedBudget > 0) && (
                          <div className={cn(
                            "text-[10px] sm:text-xs font-bold leading-relaxed flex items-start gap-1 pb-0.5 pt-1.5 border-t border-slate-200/30 dark:border-slate-800/40",
                            isOverProposed ? "text-rose-600 dark:text-rose-400" : "text-slate-600 dark:text-slate-400"
                          )}>
                            {isOverProposed ? (
                              <>
                                <AlertCircle size={12} className="shrink-0 mt-0.5 text-rose-500" />
                                <span>Limit is below monthly spent by <strong className="font-extrabold text-rose-600 dark:text-[#f87171]">{formatCurrency(selectedCategorySpent - proposedBudget, settings.currency)}</strong>.</span>
                              </>
                            ) : (
                              <>
                                <Sparkles size={12} className="shrink-0 mt-0.5 text-emerald-500" />
                                <span>You have <strong className="font-extrabold text-[#10b981] dark:text-[#34d399]">{formatCurrency(proposedBudget - selectedCategorySpent, settings.currency)}</strong> safe spending headroom.</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Monthly Limit Input Group */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-slate-355 block">
                      Limit Amount ({getCurrencySymbol(settings.currency)} / {settings.currency})
                    </label>
                    <div className="relative flex items-stretch">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <span className="text-sm font-black text-black dark:text-white select-none">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        type="number" 
                        placeholder="Enter budget allowance"
                        className="w-full pl-7 pr-12 py-2 bg-slate-50 dark:bg-[#161d2a] border border-slate-250 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-black text-black dark:text-white outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-mono"
                        value={targetBudgetVal}
                        onChange={(e) => setTargetBudgetVal(e.target.value)}
                        autoFocus
                      />
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5">
                        <span className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">
                          {settings.currency}
                        </span>
                      </div>
                    </div>

                    {/* Quick helper adjust shortcuts */}
                    <div className="flex items-center gap-1 flex-wrap pt-1">
                      {[-100, -50, 50, 100].map(val => {
                        const isDecrease = val < 0;
                        return (
                          <button
                            key={`quick-adjust-${val}`}
                            type="button"
                            onClick={() => {
                              const cur = parseFloat(targetBudgetVal) || 0;
                              const next = Math.max(0, cur + val);
                              setTargetBudgetVal(next.toString());
                            }}
                            className={cn(
                              "text-[10px] sm:text-xs font-bold uppercase px-2 py-1 rounded-lg border transition-all active:scale-95 cursor-pointer select-none",
                              isDecrease 
                                ? "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100 dark:bg-rose-950/10 dark:text-rose-400 dark:border-rose-900/30"
                                : "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950/10 dark:text-emerald-400 dark:border-emerald-900/30"
                            )}
                          >
                            {val > 0 ? `+${val}` : `${val}`}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setTargetBudgetVal('0')}
                        className="text-[10px] sm:text-xs font-bold uppercase px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#161d2a] hover:bg-slate-100 dark:hover:bg-[#20293a] transition-all cursor-pointer select-none"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                {/* Footer Modal Action Buttons */}
                <div className="pt-4 flex items-center gap-2.5 border-t border-slate-100 dark:border-slate-800/85">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }}
                    className="btn-secondary flex-1 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      if (targetCategoryId) {
                        updateCategory(targetCategoryId, { budget: parseFloat(targetBudgetVal) || 0 });
                      }
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }}
                    disabled={!targetCategoryId}
                    className="btn-primary flex-1 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    Save Limit
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
