import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { ConfirmModal } from './ConfirmModal';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, Edit2, Check, X, Filter, Plus, ChevronDown, ChevronLeft, AlertCircle, Sparkles, Trash2 } from 'lucide-react';
import { Category } from '../types';

export function Budgets() {
  const { transactions, categories, settings, updateCategory, addCategory } = useApp();
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [filterMonthOnly, setFilterMonthOnly] = useState<string>(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);

  const monthsList = [
    { value: 'all', label: 'All Months' },
    { value: '01', label: 'Jan' },
    { value: '02', label: 'Feb' },
    { value: '03', label: 'Mar' },
    { value: '04', label: 'Apr' },
    { value: '05', label: 'May' },
    { value: '06', label: 'Jun' },
    { value: '07', label: 'Jul' },
    { value: '08', label: 'Aug' },
    { value: '09', label: 'Sep' },
    { value: '10', label: 'Oct' },
    { value: '11', label: 'Nov' },
    { value: '12', label: 'Dec' },
  ];
  const [showAll, setShowAll] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState('');
  const [targetCategoryName, setTargetCategoryName] = useState('');
  const [targetBudgetVal, setTargetBudgetVal] = useState('0');
  const [isSelectOpen, setIsSelectOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  
  const d = new Date();
  const currentMonthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const currentYearStr = d.getFullYear().toString();
  
  const budgetData = categories
    .filter(c => c.name !== 'Income')
    .map(cat => {
      const spent = transactions
        .filter(t => {
          let isCorrectDate = false;
          if (filterYear === 'all') {
            isCorrectDate = filterMonthOnly === 'all' || t.date.startsWith(filterMonthOnly);
          } else {
            isCorrectDate = (t.date.startsWith(filterYear)) && (filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly);
          }
          return isCorrectDate && t.category === cat.name && t.type === 'expense';
        })
        .reduce((sum, t) => sum + t.amount, 0);
      
      const budget = filterMonthOnly === 'all' ? cat.budget * 12 : cat.budget;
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
           <button onClick={() => window.history.length > 2 ? window.history.back() : window.dispatchEvent(new CustomEvent('set-active-tab', { detail: 'dashboard' }))} className="text-white hover:text-white/80 p-2 -ml-2 transition-colors cursor-pointer">
              <ChevronLeft size={24} />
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
              <div className="flex items-center gap-2">
                <div className="relative">
                  <select 
                    className="appearance-none bg-slate-50 border border-slate-100 rounded-full pl-3 pr-7 py-1.5 text-[10px] font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    value={filterMonthOnly}
                    onChange={(e) => setFilterMonthOnly(e.target.value)}
                  >
                    {filterYear === 'all' ? (
                      <>
                        <option value="all">All Months</option>
                        {Array.from(new Set(transactions.map(t => t.date.slice(0, 7)))).sort((a, b) => b.localeCompare(a)).map(ym => {
                          const dateObj = new Date(ym + "-15");
                          return <option key={ym} value={ym}>{dateObj.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</option>;
                        })}
                      </>
                    ) : (
                      monthsList.map(m => (
                        <option key={m.value} value={m.value}>
                          {m.value === 'all' ? m.label : `${m.label} '${filterYear.slice(-2)}`}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
                
                <div className="relative">
                  <select 
                    className="appearance-none bg-slate-50 border border-slate-100 rounded-full pl-3 pr-7 py-1.5 text-[10px] font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    value={filterYear}
                    onChange={(e) => {
                      setFilterYear(e.target.value);
                      setFilterMonthOnly('all');
                    }}
                  >
                    <option value={currentYearStr}>Year {currentYearStr}</option>
                    <option value="all">All Years</option>
                    {Array.from(new Set(transactions.map(t => t.date.slice(0, 4))))
                      .filter(y => y !== currentYearStr && !isNaN(Number(y)))
                      .sort((a, b) => b.localeCompare(a))
                      .map(y => (
                        <option key={y} value={y}>Year {y}</option>
                      ))}
                  </select>
                  <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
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

      <div className="flex flex-col gap-2.5 sm:gap-3 px-4 sm:px-6 max-w-2xl mx-auto mt-4 pb-20">
        {budgetData.length === 0 ? (
          <div className="py-20 text-center space-y-4 bg-surface-200 dark:bg-surface-800/35 rounded-3xl border border-dashed border-surface-300 dark:border-surface-750">
             <div className="w-16 h-16 bg-surface-100 dark:bg-surface-850 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Edit2 size={24} className="text-surface-300 dark:text-surface-600" />
             </div>
             <div>
                <p className="font-bold text-surface-900 dark:text-surface-100 text-xl tracking-tight">No Budgets Defined</p>
                <p className="text-sm text-surface-500 max-w-sm mx-auto mt-1 font-medium">Add budget limits to track and optimize your financial flow.</p>
             </div>
          </div>
        ) : (
          budgetData.map((cat) => (
            <div 
              key={cat.id} 
              id={`budget-card-${cat.id}`} 
              onClick={() => {
                setTargetCategoryId(cat.id);
                setTargetCategoryName(cat.name);
                setTargetBudgetVal(cat.budget.toString());
                setIsModalOpen(true);
              }}
              className="group p-3 sm:p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex items-start justify-between gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden" 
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
              <div className="flex flex-col items-end text-right shrink-0 relative transition-all duration-300">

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
            setTargetCategoryName(categories[0].name);
            setTargetBudgetVal(categories[0].budget.toString());
          }
          setIsModalOpen(true);
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-[#386df6] text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(56, 109, 246, 0.4)` }}
        title="Set Category Limits"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* Budget Limit Setup Modal */}
      <AnimatePresence>
        {isModalOpen && (() => {
          const selectedCategoryObj = categories.find(c => c.id === targetCategoryId);
          const selectedCategorySpent = selectedCategoryObj ? transactions
            .filter(t => {
              let isCorrectDate = false;
                if (filterYear === 'all') {
                  isCorrectDate = filterMonthOnly === 'all' || t.date.startsWith(filterMonthOnly);
                } else {
                  isCorrectDate = (t.date.startsWith(filterYear)) && (filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly);
                }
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
                className="relative bg-white dark:bg-surface-900 max-w-md w-full p-5 sm:p-6 rounded-[24px] shadow-2xl border border-surface-200 dark:border-surface-800 z-10 space-y-4 animate-fade-in overflow-visible ring-1 ring-black/5 dark:ring-white/10"
              >
                {/* Modal Title */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/60 font-sans">
                  <div>
                    <h3 className="font-extrabold text-lg text-black dark:text-white tracking-tight leading-none">
                      Add Budgets Limits
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-semibold">
                      Set monthly limits for your categories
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
                  <div className="space-y-1.5 relative">
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 block pl-1">
                      Target Category
                    </label>
                    <input
                      type="text"
                      list="budget-categories-list"
                      placeholder="Type or select category"
                      value={targetCategoryName || ''}
                      onChange={(e) => {
                        setTargetCategoryName(e.target.value);
                        const matched = categories.find(c => (c.name || '').toLowerCase() === e.target.value.toLowerCase());
                        if (matched) setTargetCategoryId(matched.id);
                        else setTargetCategoryId('');
                      }}
                      className="w-full px-4 py-3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl text-sm font-bold text-surface-900 dark:text-white shadow-sm focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
                    />
                    <datalist id="budget-categories-list">
                      {categories.filter(c => c.name !== 'Income').map(c => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>
                  </div>

                  {/* Realtime Envelope Live-Preview Card */}
                  {selectedCategoryObj && (
                    <div className="p-3.5 sm:p-4 rounded-[20px] bg-surface-50 dark:bg-surface-800/50 space-y-3 shadow-inner ring-1 ring-inset ring-surface-200 dark:ring-surface-700/50 animate-fade-in relative overflow-hidden">
                      <div className="absolute inset-0 opacity-[0.03] dark:opacity-10 pointer-events-none" style={{ background: `linear-gradient(135deg, ${selectedCategoryObj.color}, transparent 60%)`}} />
                      <div className="relative z-10 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-surface-500 dark:text-surface-400 tracking-widest">
                          Real-Time Outlook
                        </span>
                        <span className={cn(
                          "text-[9px] font-black uppercase px-2 py-0.5 rounded-lg tracking-widest leading-none shadow-sm",
                          isOverProposed 
                            ? "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 ring-1 ring-rose-500/20" 
                            : proposedBudget > 0 
                              ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 ring-1 ring-emerald-500/20" 
                              : "bg-surface-100 text-surface-500 dark:bg-surface-700 dark:text-surface-400 ring-1 ring-surface-200 dark:ring-surface-600"
                        )}>
                          {isOverProposed ? 'Requires Attention' : proposedBudget > 0 ? 'Safe Limit' : 'Unlimited'}
                        </span>
                      </div>

                      <div className="relative z-10 flex items-center gap-3 border-b border-surface-200/50 dark:border-surface-700/50 pb-2.5">
                        <div 
                          className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-white shadow-md shrink-0 ring-2 ring-white/20"
                          style={{ backgroundColor: selectedCategoryObj.color }}
                        >
                          <TrendingUp size={16} strokeWidth={2.5} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-black text-sm text-surface-900 dark:text-white leading-tight truncate">
                            {selectedCategoryObj.name}
                          </h4>
                          <p className="text-[10px] font-bold text-surface-500 dark:text-surface-400 mt-0.5 tracking-wide">
                            Spent this month / Monthly limit
                          </p>
                        </div>
                      </div>

                      {/* Real-time bar indicators style */}
                      <div className="relative z-10 space-y-2">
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
                  <div className="space-y-1.5 pt-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 block pl-1">
                      Limit Amount
                    </label>
                    <div className="relative flex items-stretch">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                        <span className="text-sm font-black text-surface-400 select-none">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        type="number" 
                        placeholder="Enter budget allowance"
                        className="w-full pl-8 pr-12 py-3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl text-sm font-black text-surface-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-mono shadow-sm"
                        value={targetBudgetVal}
                        onChange={(e) => setTargetBudgetVal(e.target.value)}
                        autoFocus
                      />
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5">
                        <span className="text-[10px] font-black uppercase text-surface-400 tracking-widest">
                          {settings.currency}
                        </span>
                      </div>
                    </div>

                    {/* Quick helper adjust shortcuts */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-2">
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
                              "text-[11px] font-black uppercase px-2.5 py-1.5 rounded-xl border transition-all active:scale-95 cursor-pointer select-none",
                              isDecrease 
                                ? "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100 hover:border-rose-300 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 dark:hover:bg-rose-900/30"
                                : "bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 dark:hover:bg-emerald-900/30"
                            )}
                          >
                            {val > 0 ? `+${val}` : `${val}`}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setTargetBudgetVal('0')}
                        className="text-[11px] font-black uppercase px-2.5 py-1.5 rounded-xl border border-surface-200 dark:border-surface-700 text-surface-500 dark:text-surface-400 bg-surface-50 dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700/60 transition-all cursor-pointer select-none ml-auto"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                {/* Footer Modal Action Buttons */}
                <div className="pt-2 flex flex-col gap-3 border-t border-surface-100 dark:border-surface-800/85">
                  {targetCategoryId && categories.find(c => c.id === targetCategoryId)?.budget ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeleteConfirmOpen(true);
                      }}
                      className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-800 rounded-[14px] text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Trash2 size={16} strokeWidth={2.5} /> Remove Budget
                    </button>
                  ) : null}
                  <div className="flex items-center gap-3">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }}
                    className="flex-1 py-3 px-4 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 rounded-[14px] text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-sm active:scale-95"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      const finalBudget = parseFloat(targetBudgetVal) || 0;
                      if (targetCategoryId) {
                        updateCategory(targetCategoryId, { budget: finalBudget });
                      } else if (targetCategoryName.trim()) {
                        // Create a new category if it doesn't exist
                        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
                        const randomColor = colors[Math.floor(Math.random() * colors.length)];
                        const newCat = {
                          name: targetCategoryName.trim(),
                          budget: finalBudget,
                          icon: 'Tag',
                          color: randomColor,
                          isEssential: false
                        };
                        addCategory(newCat);
                      }
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }}
                    disabled={!targetCategoryId && !targetCategoryName.trim()}
                    className="flex-1 py-3 px-4 bg-primary text-white hover:bg-primary-600 rounded-[14px] text-xs font-black uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95"
                  >
                    Save Limit
                  </button>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title="Remove Budget"
        message="Are you sure you want to remove this budget? The category will no longer have a maximum target limit."
        confirmText="Remove"
        cancelText="Cancel"
        onConfirm={() => {
          if (targetCategoryId) {
            updateCategory(targetCategoryId, { budget: 0 });
            setIsModalOpen(false);
          }
          setIsDeleteConfirmOpen(false);
        }}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        isDestructive={true}
      />
      
    </div>
  );
}
