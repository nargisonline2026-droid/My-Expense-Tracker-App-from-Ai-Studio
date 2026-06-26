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
    <div id="budgets-view" className="pb-12 bg-surface-50 min-h-screen relative overflow-hidden -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8">
      {/* Blue Header Section */}
      <div className="bg-[#386df6] px-6 pt-12 pb-24 rounded-b-[40px] text-white">
        <div className="flex items-center justify-between mb-2">
           <button className="text-white hover:text-white/80 p-2 -ml-2 transition-colors">
              <ChevronDown size={24} className="rotate-90" />
           </button>
           <h2 className="text-xl font-bold tracking-wide">Budgets</h2>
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
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.1)] border border-slate-100">
           <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-slate-900 text-sm">Budgets Summary</h3>
              <div className="flex bg-slate-50 border border-slate-100 rounded-full px-3 py-1.5 text-[10px] font-bold text-slate-500 items-center gap-1.5">
                 <span>{viewMode === 'monthly' ? new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : currentYearStr}</span>
                 <ChevronDown size={12} className="text-slate-400" />
              </div>
           </div>

           <div className="flex items-center gap-5">
              {/* Circular Chart Placeholder */}
              <div className="w-16 h-16 rounded-full border-4 border-slate-100 flex items-center justify-center relative shrink-0">
                 <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <circle strokeWidth="4" r="16" cx="18" cy="18" fill="transparent" className="stroke-slate-100" />
                    <circle strokeWidth="4" strokeDasharray={`${Math.min(overallProgress, 100)}, 100`} strokeLinecap="round" r="16" cx="18" cy="18" fill="transparent" className="stroke-[#386df6]" />
                 </svg>
                 <span className="text-[11px] font-bold text-[#386df6]">{overallProgress.toFixed(0)}%</span>
              </div>
              <div className="flex-1 min-w-0">
                 <p className="text-xs font-bold text-slate-900 mb-0.5">My Budget</p>
                 <p className="text-[10px] font-medium text-slate-400 tabular-nums">
                    {formatCurrency(overallSpent, settings.currency)} from {formatCurrency(overallBudget, settings.currency)}
                 </p>
              </div>
              <div className="text-right shrink-0">
                 <p className="text-sm font-black text-[#10b981] tabular-nums">
                    {formatCurrency(Math.max(0, overallBudget - overallSpent), settings.currency)}
                 </p>
              </div>
           </div>
        </div>
      </div>

      <div className="flex flex-col gap-0 px-6 max-w-2xl mx-auto mt-4 pb-20">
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
              className="bg-white p-4 transition-all group flex items-start justify-between gap-4 cursor-pointer" 
            >
              {/* Left: Indicator Category Icon */}
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm mt-1" 
                style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
              >
                <TrendingUp size={20} strokeWidth={2.5} />
              </div>

              {/* Center: Info & Progress */}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-900 text-[15px] tracking-tight leading-tight">
                  {cat.name}
                </h3>
                <p className="text-[11px] font-medium text-slate-400 mb-2">
                  {formatCurrency(cat.spent, settings.currency)} from {formatCurrency(cat.budget, settings.currency)}
                </p>
                <div className="h-[3px] bg-slate-100 rounded-full overflow-hidden w-full max-w-[200px]">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(cat.progress, 100)}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full transition-all duration-300"
                    style={{ backgroundColor: cat.color }}
                  />
                </div>
              </div>

              {/* Right Side: Remaining */}
              <div className="flex flex-col items-end text-right shrink-0">
                {cat.budget > 0 && cat.spent > cat.budget ? (
                  <>
                     <p className="text-[13px] font-bold text-rose-500 tabular-nums">
                        -{formatCurrency(cat.spent - cat.budget, settings.currency)}
                     </p>
                     <p className="text-[10px] font-medium text-slate-400">Over</p>
                  </>
                ) : (
                  <>
                     <p className="text-[13px] font-bold text-[#10b981] tabular-nums">
                        {cat.budget > 0 ? formatCurrency(cat.budget - cat.spent, settings.currency) : 'Unset'}
                     </p>
                     <p className="text-[10px] font-medium text-slate-400">Remaining</p>
                  </>
                )}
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
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-[#386df6] text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(56, 109, 246, 0.4)` }}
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
