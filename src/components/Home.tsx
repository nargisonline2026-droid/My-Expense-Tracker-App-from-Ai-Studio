import React, { useState, useEffect, useRef } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  PieChart as PieIcon,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
  Wallet
} from 'lucide-react';
import { 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function Home() {
  const { transactions, categories, settings } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  
  // Default select current month for report view
  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [filterType, setFilterType] = useState<'month' | 'range' | 'all'>('month');
  
  // Custom Date Range State
  const [startDateStr, setStartDateStr] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDateStr, setEndDateStr] = useState<string>(() => {
    return new Date().toISOString().slice(0, 10);
  });
  
  // Custom Month Picker Calendar Dropdown State
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  
  // Calendar Year & Month navigation state in the picker
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());

  useEffect(() => {
    setIsMounted(true);
    // Click outside handler for calendar dropdown
    function handleClickOutside(event: MouseEvent) {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setIsCalendarOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const monthTransactions = filterType === 'all'
    ? transactions
    : filterType === 'month'
      ? transactions.filter(t => t.date.startsWith(selectedMonth))
      : transactions.filter(t => {
          const tDate = t.date.slice(0, 10); // YYYY-MM-DD
          return tDate >= startDateStr && tDate <= endDateStr;
        });
  
  const totalIncome = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const totalCash = monthTransactions.filter(t => t.type === 'cash').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses + totalCash;

  // Pie chart data and distribution stats sorted by amount descending
  const categorySpending = categories.map(cat => {
    const expenses = monthTransactions.filter(t => t.category === cat.name && t.type === 'expense');
    const amount = expenses.reduce((sum, t) => sum + t.amount, 0);
    return { name: cat.name, value: amount, color: cat.color, count: expenses.length };
  })
  .filter(c => c.value > 0)
  .sort((a, b) => b.value - a.value);

  // Available months for calculations and visual highlights
  const availableMonths = Array.from(new Set(transactions.map(t => t.date.slice(0, 7)))).sort().reverse();
  if (!availableMonths.includes(currentMonthStr)) {
    availableMonths.unshift(currentMonthStr);
  }

  // Calculate trends relative to last month/period
  let incomeTrend = null;
  let expenseTrend = null;

  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? '+100%' : '0%';
    const diff = ((current - previous) / previous) * 100;
    return `${diff > 0 ? '+' : ''}${diff.toFixed(0)}% ${diff > 0 ? '↑' : '↓'}`;
  };

  if (filterType === 'month') {
    const lastMonth = new Date(selectedMonth + "-15");
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const lastMonthStr = lastMonth.toISOString().slice(0, 7);
    const lastMonthTransactions = transactions.filter(t => t.date.startsWith(lastMonthStr));
    
    const lastMonthIncome = lastMonthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const lastMonthExpenses = lastMonthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    incomeTrend = calculateTrend(totalIncome, lastMonthIncome);
    expenseTrend = calculateTrend(totalExpenses, lastMonthExpenses);
  } else if (filterType === 'range') {
    const startObj = new Date(startDateStr);
    const endObj = new Date(endDateStr);
    const diffTime = Math.abs(endObj.getTime() - startObj.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
    
    const prevEndObj = new Date(startObj.getTime() - (1000 * 60 * 60 * 24));
    const prevStartObj = new Date(prevEndObj.getTime() - (diffDays * 1000 * 60 * 60 * 24));
    
    const prevStartStr = prevStartObj.toISOString().slice(0, 10);
    const prevEndStr = prevEndObj.toISOString().slice(0, 10);
    
    const prevTransactions = transactions.filter(t => {
      const d = t.date.slice(0, 10);
      return d >= prevStartStr && d <= prevEndStr;
    });
    
    const prevIncome = prevTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const prevExpenses = prevTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    
    incomeTrend = calculateTrend(totalIncome, prevIncome);
    expenseTrend = calculateTrend(totalExpenses, prevExpenses);
  }

  // Calendar controls: Month names helper
  const monthsList = [
    { name: 'Jan', value: '01' },
    { name: 'Feb', value: '02' },
    { name: 'Mar', value: '03' },
    { name: 'Apr', value: '04' },
    { name: 'May', value: '05' },
    { name: 'Jun', value: '06' },
    { name: 'Jul', value: '07' },
    { name: 'Aug', value: '08' },
    { name: 'Sep', value: '09' },
    { name: 'Oct', value: '10' },
    { name: 'Nov', value: '11' },
    { name: 'Dec', value: '12' }
  ];

  // Quick navigation: handle next/previous transitions
  const handlePrevMonth = () => {
    if (filterType === 'all') {
      setFilterType('month');
      const latestMonth = availableMonths[0] || currentMonthStr;
      setSelectedMonth(latestMonth);
      setCalendarYear(parseInt(latestMonth.split('-')[0], 10));
      return;
    }
    if (filterType === 'month') {
      const [year, month] = selectedMonth.split('-').map(Number);
      let targetMonth = month - 1;
      let targetYear = year;
      if (targetMonth === 0) {
        targetMonth = 12;
        targetYear = year - 1;
      }
      setSelectedMonth(`${targetYear}-${String(targetMonth).padStart(2, '0')}`);
      setCalendarYear(targetYear);
    } else {
      // range mode: shift range by duration backward
      const sDate = new Date(startDateStr);
      const eDate = new Date(endDateStr);
      const diffTime = Math.abs(eDate.getTime() - sDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
      
      const newEnd = new Date(sDate.getTime() - (1000 * 60 * 60 * 24));
      const newStart = new Date(newEnd.getTime() - (diffDays * 1000 * 60 * 60 * 24));
      
      setStartDateStr(newStart.toISOString().slice(0, 10));
      setEndDateStr(newEnd.toISOString().slice(0, 10));
      setCalendarMonth(newStart.getMonth());
      setCalendarYear(newStart.getFullYear());
    }
  };

  const handleNextMonth = () => {
    if (filterType === 'all') return;
    if (filterType === 'month') {
      const [year, month] = selectedMonth.split('-').map(Number);
      let targetMonth = month + 1;
      let targetYear = year;
      if (targetMonth === 13) {
        targetMonth = 1;
        targetYear = year + 1;
      }
      setSelectedMonth(`${targetYear}-${String(targetMonth).padStart(2, '0')}`);
      setCalendarYear(targetYear);
    } else {
      // range mode: shift range by duration forward
      const sDate = new Date(startDateStr);
      const eDate = new Date(endDateStr);
      const diffTime = Math.abs(eDate.getTime() - sDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
      
      const newStart = new Date(eDate.getTime() + (1000 * 60 * 60 * 24));
      const newEnd = new Date(newStart.getTime() + (diffDays * 1000 * 60 * 60 * 24));
      
      setStartDateStr(newStart.toISOString().slice(0, 10));
      setEndDateStr(newEnd.toISOString().slice(0, 10));
      setCalendarMonth(newStart.getMonth());
      setCalendarYear(newStart.getFullYear());
    }
  };

  // Helper to format the displayed period label
  const formatMonthLabel = () => {
    if (filterType === 'all') return 'All Time';
    if (filterType === 'month') {
      const [y, m] = selectedMonth.split('-');
      const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
      return dateObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    // Filter mode 'range'
    const sDate = new Date(startDateStr);
    const eDate = new Date(endDateStr);
    
    if (startDateStr === endDateStr) {
      return sDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
    
    const optionsStart: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    const optionsEnd: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    return `${sDate.toLocaleDateString(undefined, optionsStart)} - ${eDate.toLocaleDateString(undefined, optionsEnd)}`;
  };

  // Month navigation changer inside Day calendar view
  const changeCalendarMonth = (offset: number) => {
    let nextMonth = calendarMonth + offset;
    let nextYear = calendarYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setCalendarMonth(nextMonth);
    setCalendarYear(nextYear);
  };

  return (
    <div id="dashboard-view" className="space-y-4 md:space-y-5 pb-36 sm:pb-40 md:pb-12">
      {/* Header with Monthly Calendar Selection System */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 md:gap-4">
         <div className="space-y-0.5">
            <h2 className="text-xl md:text-3xl font-black text-surface-900 tracking-tight leading-none">Financial Report</h2>
         </div>
         
         {/* Beautiful highly-visible prominent Interactive calendar controller */}
         <div className="relative flex flex-wrap items-center gap-2 sm:gap-3" ref={calendarRef}>
           <span className="text-[10px] font-black tracking-widest text-[#2962FF] dark:text-blue-400 uppercase hidden md:inline-block">
             Reporting Period:
           </span>
           <div className="flex items-center bg-surface-100 dark:bg-surface-900 border-2 border-primary/20 dark:border-primary/30 p-1 rounded-2xl shadow-md transition-all hover:border-primary/45">
             <button 
               onClick={handlePrevMonth}
               className="p-2 hover:bg-surface-200/85 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 dark:text-surface-400 dark:hover:text-white rounded-xl transition-all active:scale-95"
               title="Previous Period"
             >
               <ChevronLeft size={18} className="text-primary dark:text-blue-400" />
             </button>
             
             <button
               onClick={() => {
                 setIsCalendarOpen(!isCalendarOpen);
                 if (filterType === 'month') {
                   setCalendarYear(parseInt(selectedMonth.split('-')[0], 10));
                 } else {
                   const sDate = new Date(startDateStr);
                   setCalendarYear(sDate.getFullYear());
                   setCalendarMonth(sDate.getMonth());
                 }
               }}
               className="flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wide transition-all bg-[#2962FF] text-white shadow-md hover:bg-[#1952e6] active:scale-95"
             >
               <Calendar size={15} className="text-white animate-pulse" />
               <span>{formatMonthLabel()}</span>
             </button>
             
             <button 
               onClick={handleNextMonth}
               disabled={filterType === 'all'}
               className={cn(
                 "p-2 text-surface-600 rounded-xl transition-all active:scale-95",
                 filterType === 'all' 
                   ? "opacity-30 cursor-not-allowed" 
                   : "hover:bg-surface-200/85 dark:hover:bg-surface-800 hover:text-surface-955 dark:text-surface-400 dark:hover:text-white"
               )}
               title="Next Period"
             >
               <ChevronRight size={18} className="text-primary dark:text-blue-400 animate-pulse" />
             </button>
           </div>
 
           {/* Dropdown Calendar Picker Sheet */}
           <AnimatePresence>
             {isCalendarOpen && (
               <motion.div
                 initial={{ opacity: 0, y: 12, scale: 0.95 }}
                 animate={{ opacity: 1, y: 0, scale: 1 }}
                 exit={{ opacity: 0, y: 12, scale: 0.95 }}
                 transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                 className="absolute right-0 top-full mt-3 w-[290px] sm:w-[320px] bg-white dark:bg-surface-900 border-2 border-primary/10 dark:border-surface-700 rounded-2xl shadow-2xl p-4 sm:p-5 z-50 overflow-hidden"
               >
                 {/* Elegant Popup Header with Close icon */}
                 <div className="flex items-center justify-between mb-3 border-b border-surface-100 dark:border-surface-800 pb-2">
                   <span className="text-[10px] font-black uppercase tracking-wider text-surface-500 dark:text-surface-400">
                     Select Period
                   </span>
                   <button
                     type="button"
                     onClick={() => setIsCalendarOpen(false)}
                     className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 hover:text-surface-950 dark:hover:text-white rounded-lg transition-all active:scale-90"
                     title="Close Calendar"
                   >
                     <X size={15} />
                   </button>
                 </div>

                 {/* Segmented Mode Selector Tab Control */}
                 <div className="flex bg-surface-100 dark:bg-surface-800/60 p-1 rounded-xl mb-3 text-[11px] font-bold gap-1 border border-surface-200/40 dark:border-surface-700/30">
                   <button
                     type="button"
                     onClick={() => setFilterType('month')}
                     className={cn(
                       "flex-1 py-1.5 rounded-xl transition-all text-center",
                       filterType === 'month'
                         ? "bg-white dark:bg-surface-900 text-[#2962FF] dark:text-blue-400 shadow-sm font-black"
                         : "text-surface-500 hover:text-surface-800 dark:hover:text-surface-205"
                     )}
                   >
                     Monthly Filter
                   </button>
                   <button
                     type="button"
                     onClick={() => setFilterType('range')}
                     className={cn(
                       "flex-1 py-1.5 rounded-xl transition-all text-center",
                       filterType === 'range'
                         ? "bg-white dark:bg-surface-900 text-[#2962FF] dark:text-blue-400 shadow-sm font-black"
                         : "text-surface-500 hover:text-surface-800 dark:hover:text-surface-205"
                     )}
                   >
                     Date Selector
                   </button>
                 </div>

                 {filterType === 'month' ? (
                   <>
                     {/* Monthly view Year selector */}
                     <div className="flex items-center justify-between mb-3 border-b border-surface-150 dark:border-surface-805 pb-3 animate-fadeIn">
                       <button 
                         onClick={() => setCalendarYear(prev => prev - 1)}
                         className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 rounded-md transition-colors"
                       >
                         <ChevronLeft size={16} />
                       </button>
                       <span className="text-sm font-black text-surface-900 dark:text-white tracking-wider font-sans">
                         {calendarYear}
                       </span>
                       <button 
                         onClick={() => setCalendarYear(prev => prev + 1)}
                         className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 rounded-md transition-colors"
                       >
                         <ChevronRight size={16} />
                       </button>
                     </div>

                     {/* Visual Month Selector Grid */}
                     <div className="grid grid-cols-3 gap-2 animate-fadeIn">
                       {monthsList.map((m) => {
                         const monthKey = `${calendarYear}-${m.value}`;
                         const isSelected = selectedMonth === monthKey;
                         const isCurrentMonth = new Date().toISOString().startsWith(monthKey);
                         const txInMonth = transactions.filter(t => t.date.startsWith(monthKey));
                         const hasData = txInMonth.length > 0;
                         const expenseSum = txInMonth.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

                         return (
                           <button
                             key={m.value}
                             onClick={() => {
                               setSelectedMonth(monthKey);
                               setIsCalendarOpen(false);
                             }}
                             className={cn(
                               "flex flex-col items-center justify-between py-2 px-1.5 rounded-xl border text-center transition-all relative group/month",
                               isSelected 
                                 ? "bg-[#2962FF] border-[#2962FF] text-white shadow-md shadow-primary/10"
                                 : isCurrentMonth
                                   ? "bg-primary/5 dark:bg-primary/15 border-primary/20 text-[#2962FF] hover:bg-primary/10"
                                   : hasData
                                     ? "bg-surface-50 dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-900 hover:bg-surface-100 hover:border-surface-300"
                                     : "bg-surface-50/40 dark:bg-surface-850/40 border-transparent text-surface-400 hover:bg-surface-100"
                             )}
                           >
                             <span className="text-[11px] font-extrabold tracking-wide">{m.name}</span>
                             {hasData ? (
                               <span className={cn(
                                 "text-[8px] font-mono mt-1 font-semibold",
                                 isSelected ? "text-white/80" : "text-danger"
                               )}>
                                 -{formatCurrency(expenseSum, settings.currency).split('.')[0]}
                               </span>
                             ) : (
                               <span className="text-[7px] text-surface-400 dark:text-surface-500 mt-1 font-bold">no rx</span>
                             )}
                             {hasData && !isSelected && (
                               <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#2962FF]" />
                             )}
                           </button>
                         );
                       })}
                     </div>
                   </>
                 ) : (
                   <div className="space-y-3 animate-fadeIn">
                     {/* Calendar Header with Month names & Year */}
                     <div className="flex items-center justify-between mb-2 pb-2 border-b border-surface-150 dark:border-surface-805">
                       <button 
                         type="button"
                         onClick={() => changeCalendarMonth(-1)}
                         className="p-1.5 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 rounded-lg transition-colors"
                       >
                         <ChevronLeft size={16} />
                       </button>
                       <span className="text-xs font-black text-surface-900 dark:text-white tracking-wide font-sans">
                         {new Date(calendarYear, calendarMonth).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                       </span>
                       <button 
                         type="button"
                         onClick={() => changeCalendarMonth(1)}
                         className="p-1.5 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 rounded-lg transition-colors"
                       >
                         <ChevronRight size={16} />
                       </button>
                     </div>

                     {/* Weekday labels */}
                     <div className="grid grid-cols-7 gap-1 text-center font-mono">
                       {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                         <span key={day} className="text-[9px] font-black text-surface-400 uppercase tracking-wider py-1">
                           {day}
                         </span>
                       ))}
                     </div>

                     {/* Days physical Grid */}
                     <div className="grid grid-cols-7 gap-1">
                       {Array.from({ length: new Date(calendarYear, calendarMonth, 1).getDay() }).map((_, idx) => (
                         <div key={`empty-${idx}`} className="h-7 w-7" />
                       ))}
                       
                       {Array.from({ length: new Date(calendarYear, calendarMonth + 1, 0).getDate() }).map((_, idx) => {
                         const dayNum = idx + 1;
                         const dStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                         
                         const isStart = dStr === startDateStr;
                         const isEnd = dStr === endDateStr;
                         const isInRange = dStr >= startDateStr && dStr <= endDateStr;
                         const isToday = new Date().toISOString().slice(0, 10) === dStr;

                         return (
                           <button
                             key={`day-${dayNum}`}
                             type="button"
                             onClick={() => {
                               if (startDateStr === endDateStr) {
                                 if (dStr < startDateStr) {
                                   setStartDateStr(dStr);
                                   setEndDateStr(startDateStr);
                                 } else {
                                   setEndDateStr(dStr);
                                 }
                               } else {
                                 setStartDateStr(dStr);
                                 setEndDateStr(dStr);
                               }
                             }}
                             className={cn(
                               "h-7 w-7 text-[10.5px] font-extrabold rounded-lg flex items-center justify-center transition-all relative",
                               isStart || isEnd
                                 ? "bg-[#2962FF] text-white shadow-sm z-10 font-black scale-105"
                                 : isInRange
                                   ? "bg-primary/10 text-[#2962FF] dark:bg-primary/20 hover:bg-primary/15 font-black"
                                   : "text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
                             )}
                           >
                             <span>{dayNum}</span>
                             {isToday && !isStart && !isEnd && (
                               <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#2962FF]" />
                             )}
                           </button>
                         );
                       })}
                     </div>

                     {/* Explicit Current Date Selection range stats */}
                     <div className="text-[10px] text-surface-500 font-extrabold text-center pt-1 italic font-mono flex flex-col gap-0.5 justify-center">
                       <span>Range selection:</span>
                       <span className="text-[#2962FF] dark:text-blue-400 font-black not-italic block">
                         {new Date(startDateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} 
                         {startDateStr !== endDateStr && ` — ${new Date(endDateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`}
                       </span>
                     </div>
                   </div>
                 )}
 
                 {/* All Time & Current Month shortcut buttons / Actions */}
                 <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-surface-150 dark:border-surface-805">
                   <button
                     onClick={() => {
                       setFilterType('all');
                       setIsCalendarOpen(false);
                     }}
                     className={cn(
                       "py-1.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider text-center border transition-all",
                       filterType === 'all'
                         ? "bg-surface-900 dark:bg-white text-white dark:text-surface-950 border-transparent"
                         : "bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 text-surface-700 dark:text-surface-300 border-transparent"
                     )}
                   >
                     Select All Time
                   </button>
                   <button
                     onClick={() => {
                       if (filterType === 'month') {
                         setSelectedMonth(currentMonthStr);
                         setCalendarYear(new Date().getFullYear());
                       } else {
                         const todayStr = new Date().toISOString().slice(0, 10);
                         const firstDayOfCurrentMonth = `${currentMonthStr}-01`;
                         setStartDateStr(firstDayOfCurrentMonth);
                         setEndDateStr(todayStr);
                         setCalendarMonth(new Date().getMonth());
                         setCalendarYear(new Date().getFullYear());
                       }
                       setIsCalendarOpen(false);
                     }}
                     className="py-1.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider text-center bg-primary/15 hover:bg-primary/20 text-[#2962FF] border-transparent transition-all"
                   >
                     Current Month
                   </button>
                 </div>

                 {/* Solid premium Close & Apply action button */}
                 <button
                   type="button"
                   onClick={() => setIsCalendarOpen(false)}
                   className="w-full mt-2.5 py-1.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest bg-[#2962FF] hover:bg-[#1952e6] text-white transition-all shadow-md active:scale-95 text-center flex items-center justify-center gap-1.5"
                   title="Apply Selection and Close"
                 >
                   <X size={13} className="text-white shrink-0" strokeWidth={3} />
                   <span>Apply & Close</span>
                 </button>
               </motion.div>
             )}
           </AnimatePresence>
         </div>
      </div>

      {/* Structured Financial Summary Grids */}
      <div id="financial-summary-layout" className="space-y-3.5">
        {/* Total Balance Compact Premium Cards block */}
        <div id="balance-grid-container" className="w-full">
          <div id="stat-savings" className="card-professional flex flex-col md:flex-row md:items-center justify-between gap-4 p-4.5 sm:p-5 hover:shadow-xl transition-all border border-primary/25 dark:border-blue-900/60 bg-gradient-to-r from-[#172554] via-[#1E3A8A] to-[#2962FF] text-white shadow-lg shadow-blue-500/5 dark:from-[#0D1535] dark:via-[#111A3E] dark:to-[#17224D]">
            <div className="flex items-center gap-3">
              <div className="p-2 sm:p-2.5 rounded-xl bg-white/10 border border-white/20 text-white shadow-inner shrink-0">
                <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[9px] font-black text-blue-200/90 dark:text-blue-300/80 uppercase tracking-widest mb-0.5 sm:mb-1">Total Balance (Net Cash Flow)</p>
                <h4 className={cn("text-xl sm:text-2xl md:text-3xl font-black tracking-tight tabular-nums leading-none", balance >= 0 ? "text-emerald-300 dark:text-emerald-400" : "text-rose-300 dark:text-rose-400")}>
                  {formatCurrency(balance, settings.currency)}
                </h4>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 border-t md:border-t-0 md:border-l border-white/10 dark:border-surface-800/80 pt-3 md:pt-0 md:pl-6 shrink-0">
              <div className="font-sans">
                <p className="text-[9px] font-bold text-blue-200/70 dark:text-blue-300/60 uppercase tracking-wider mb-0.5">Financial Health</p>
                <div className="flex items-center gap-1.5">
                  <span className={cn("w-2 h-2 rounded-full", balance >= 0 ? "bg-emerald-400 animate-pulse" : "bg-rose-400 animate-pulse")} />
                  <span className="text-[11px] font-extrabold text-blue-50">
                    {balance >= 0 ? 'Surplus Balance' : 'Wallet Deficit'}
                  </span>
                </div>
              </div>
              <div className="font-sans">
                <p className="text-[9px] font-bold text-blue-200/70 dark:text-blue-300/60 uppercase tracking-wider mb-0.5">Activity Log</p>
                <span className="text-[11px] font-black text-blue-50 block">
                  {monthTransactions.length} recorded items
                </span>
              </div>
              {totalIncome > 0 && (
                <div className="font-sans hidden xs:block">
                  <p className="text-[9px] font-bold text-blue-200/70 dark:text-blue-300/60 uppercase tracking-wider mb-0.5">Savings Rate</p>
                  <div className="flex items-center gap-1.5">
                    <div className="w-14 bg-white/20 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-400 rounded-full" 
                        style={{ width: `${Math.max(0, Math.min(100, (balance / totalIncome) * 100))}%` }} 
                      />
                    </div>
                    <span className="text-[11px] font-black text-blue-50">
                      {Math.max(0, Math.round((balance / totalIncome) * 100))}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Total Income, Total Expense, and Total Cash Unified cards (33.3% width on row size) */}
        <div id="revenue-expenses-grid" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {/* Left Card: Total Income */}
          <div 
            id="combined-income" 
            className="card-professional flex flex-row items-center justify-between p-3.5 sm:p-4 hover:shadow-lg transition-all border border-emerald-200/90 dark:border-emerald-500/20 bg-gradient-to-br from-emerald-50/40 via-emerald-500/[0.01] to-transparent dark:from-emerald-950/10 dark:via-emerald-500/[0.005] dark:to-transparent shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 animate-pulse">
                <TrendingUp className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-0.5">Total Income</p>
                <h4 className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums truncate leading-none">
                  {formatCurrency(totalIncome, settings.currency)}
                </h4>
              </div>
            </div>
            {incomeTrend && (
              <div className="text-[9px] font-black px-2 py-0.5 rounded-lg border border-emerald-500/10 bg-emerald-500/5 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 tracking-wider tabular-nums shrink-0">
                {incomeTrend}
              </div>
            )}
          </div>

          {/* Center Card: Total Expense */}
          <div 
            id="combined-expense" 
            className="card-professional flex flex-row items-center justify-between p-3.5 sm:p-4 hover:shadow-lg transition-all border border-rose-200/90 dark:border-rose-500/20 bg-gradient-to-br from-rose-50/40 via-rose-500/[0.01] to-transparent dark:from-rose-950/10 dark:via-rose-500/[0.005] dark:to-transparent shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
                <TrendingDown className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-0.5">Total Expense</p>
                <h4 className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 tracking-tight tabular-nums truncate leading-none">
                  {formatCurrency(totalExpenses, settings.currency)}
                </h4>
              </div>
            </div>
            {expenseTrend && (
              <div className="text-[9px] font-black px-2 py-0.5 rounded-lg border border-rose-500/10 bg-rose-500/5 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 tracking-wider tabular-nums shrink-0">
                {expenseTrend}
              </div>
            )}
          </div>

          {/* Right Card: Total Cash */}
          <div 
            id="combined-cash" 
            className="card-professional flex flex-row items-center justify-between p-3.5 sm:p-4 hover:shadow-lg transition-all border border-blue-200/90 dark:border-blue-500/20 bg-gradient-to-br from-blue-50/40 via-blue-500/[0.01] to-transparent dark:from-blue-950/10 dark:via-blue-500/[0.005] dark:to-transparent shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <Wallet className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-0.5">Total Cash</p>
                <h4 className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400 tracking-tight tabular-nums truncate leading-none">
                  {formatCurrency(totalCash, settings.currency)}
                </h4>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* COMPREHENSIVE CATEGORY REPORT CHART & ANALYSIS */}
      <div className="w-full">
        <section id="category-distribution-analysis" className="card-professional !p-4 md:!p-6 transition-shadow hover:shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-5 gap-3 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <PieIcon size={18} />
              </div>
              <h3 className="font-extrabold text-surface-900 text-lg tracking-tight">Category Report</h3>
            </div>
            <div className="flex flex-col md:items-end font-mono">
              <span className="text-lg font-black text-danger mt-1">-{formatCurrency(totalExpenses, settings.currency)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Visual Pie-Chart Canvas */}
            <div className="md:col-span-4 h-[180px] relative flex items-center justify-center min-w-0">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart>
                    <Pie
                      data={categorySpending}
                      innerRadius="72%"
                      outerRadius="92%"
                      paddingAngle={3}
                      cornerRadius={5}
                      dataKey="value"
                    >
                      {categorySpending.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '10.5px', background: 'var(--color-surface-100)' }}
                      itemStyle={{ fontSize: '10.5px', fontWeight: 700 }}
                      formatter={(value: number) => [formatCurrency(value, settings.currency), 'Outflow']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[8px] text-surface-400 font-bold uppercase tracking-wider">Spent</span>
                <span className="text-lg font-black text-surface-900 leading-none mt-0.5">
                  -{formatCurrency(totalExpenses, settings.currency).split('.')[0]}
                </span>
                <span className="text-[8px] text-surface-400 font-bold mt-1 text-center bg-surface-200 px-2 py-0.5 rounded-md uppercase">
                  {categorySpending.length} Categories
                </span>
              </div>
            </div>

            {/* Progress-Bar List with Weight Ratios & Frequency Indices */}
            <div className="md:col-span-8 space-y-3">
              {categorySpending.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-surface-400 border border-dashed border-surface-250 rounded-2xl bg-surface-50">
                  <PieIcon size={24} className="stroke-1 mb-2 text-surface-300" />
                  <p className="text-[9px] font-bold uppercase tracking-widest">No evaluation logs found</p>
                  <p className="text-xs text-surface-500 mt-1 max-w-[200px]">Add expense transactions to generate your dynamic category report analysis.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 max-h-[180px] overflow-y-auto pr-1 scrollbar-none">
                  {categorySpending.map((entry: any, index: number) => {
                    const percentage = totalExpenses > 0 ? (entry.value / totalExpenses) * 100 : 0;
                    return (
                      <div key={entry.name} className="space-y-1 group/item">
                        <div className="flex items-center justify-between text-xs font-semibold text-surface-850">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full shrink-0 transition-transform group-hover/item:scale-125" style={{ backgroundColor: entry.color }} />
                            <span className="truncate font-bold text-surface-900 text-[12.5px]">{entry.name}</span>
                            <span className="text-[9px] font-bold font-mono text-surface-450 bg-surface-200 px-1 py-0.5 rounded-md uppercase">
                              {entry.count} {entry.count === 1 ? 'rx' : 'rx'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono text-[11px] shrink-0">
                            <span className="text-surface-900 font-black">{formatCurrency(entry.value, settings.currency).split('.')[0]}</span>
                            <span className="text-surface-450 font-bold text-[9px]">({percentage.toFixed(0)}%)</span>
                          </div>
                        </div>
                        <div className="w-full bg-surface-200 h-1.5 rounded-full overflow-hidden relative">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(percentage, 100)}%` }}
                            transition={{ duration: 0.65, delay: index * 0.03 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: entry.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ id, title, amount, icon: Icon, color, trend, isPercentage, isNeutral }: any) {
  const { settings } = useApp();
  return (
    <div id={id} className="card-professional flex flex-col justify-between gap-4 relative group !p-5 md:!p-6 hover:shadow-lg transition-shadow border-surface-200">
      <div className="flex items-center justify-between relative z-10">
        <div className={cn("p-2.5 md:p-3 rounded-xl shadow-sm border border-surface-200 bg-surface-50 group-hover:border-primary/20 group-hover:bg-primary/[0.02] transition-colors")}>
          <Icon className={cn("w-5 h-5 md:w-6 md:h-6", color)} strokeWidth={2.5} />
        </div>
        {!isNeutral && trend && (
          <div className={cn("text-[9px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 border tabular-nums tracking-widest", 
            trend.startsWith('+') ? "text-success bg-success/5 border-success/10" : "text-danger bg-danger/5 border-danger/10"
          )}>
            {trend}
          </div>
        )}
      </div>
      <div className="relative z-10">
        <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest mb-1">{title}</p>
        <h4 className="text-xl md:text-2xl font-black text-surface-900 tracking-tight tabular-nums truncate leading-none">
          {isPercentage ? `${amount.toFixed(1)}%` : formatCurrency(amount, settings.currency)}
        </h4>
      </div>
    </div>
  );
}
