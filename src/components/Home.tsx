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
  Wallet,
  CreditCard,
  Plus
} from 'lucide-react';
import { 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { TransactionModal } from './TransactionModal';
import { Transaction } from '../types';

export function Home() {
  const { transactions, categories, settings } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  
  // Default select current month for report view
  const currentMonthStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const currentYearStr = new Date().getFullYear().toString();
  const [selectedYear, setSelectedYear] = useState(currentYearStr);
  const [filterType, setFilterType] = useState<'year' | 'month' | 'range' | 'all'>('year');
  
  // Custom Date Range State
  const [startDateStr, setStartDateStr] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDateStr, setEndDateStr] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  
  // Custom Month Picker Calendar Dropdown State
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  
  // Calendar Year & Month navigation state in the picker
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | undefined>(undefined);

  const handleOpenModal = (t?: Transaction) => {
    setSelectedTransaction(t);
    setIsModalOpen(true);
  };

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
    : filterType === 'year'
      ? transactions.filter(t => t.date.startsWith(selectedYear))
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
  } else if (filterType === 'year') {
    const lastYearStr = (parseInt(selectedYear) - 1).toString();
    const lastYearTransactions = transactions.filter(t => t.date.startsWith(lastYearStr));
    
    const lastYearIncome = lastYearTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const lastYearExpenses = lastYearTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    incomeTrend = calculateTrend(totalIncome, lastYearIncome);
    expenseTrend = calculateTrend(totalExpenses, lastYearExpenses);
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

  // Generate Comparison Chart Data
  const getChartData = () => {
    if (filterType === 'all') {
      return availableMonths.map(month => {
        const txs = transactions.filter(t => t.date.startsWith(month));
        const inc = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const exp = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const csh = txs.filter(t => t.type === 'cash').reduce((sum, t) => sum + t.amount, 0);
        const [y, m] = month.split('-');
        const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
        return {
          name: dateObj.toLocaleDateString(undefined, { month: 'short', year: '2-digit' }),
          fullDateStr: month,
          income: inc,
          expenses: exp,
          cash: csh
        };
      }).reverse(); // chronological order
    } else if (filterType === 'year') {
      return Array.from({ length: 12 }).map((_, i) => {
        const monthStr = `${selectedYear}-${String(i + 1).padStart(2, '0')}`;
        const txs = monthTransactions.filter(t => t.date.startsWith(monthStr));
        const inc = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const exp = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const csh = txs.filter(t => t.type === 'cash').reduce((sum, t) => sum + t.amount, 0);
        const dateObj = new Date(parseInt(selectedYear), i, 1);
        return {
          name: dateObj.toLocaleDateString(undefined, { month: 'short' }),
          fullDateStr: monthStr,
          income: inc,
          expenses: exp,
          cash: csh
        };
      });
    } else if (filterType === 'month') {
      const days = new Date(parseInt(selectedMonth.split('-')[0]), parseInt(selectedMonth.split('-')[1]), 0).getDate();
      return Array.from({ length: days }).map((_, i) => {
        const dayStr = `${selectedMonth}-${String(i + 1).padStart(2, '0')}`;
        const txs = monthTransactions.filter(t => t.date.startsWith(dayStr));
        const inc = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const exp = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const csh = txs.filter(t => t.type === 'cash').reduce((sum, t) => sum + t.amount, 0);
        return {
          name: String(i + 1),
          income: inc,
          expenses: exp,
          cash: csh
        };
      });
    } else {
      // Range mode
      const sDate = new Date(startDateStr);
      const eDate = new Date(endDateStr);
      const diffTime = Math.abs(eDate.getTime() - sDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      if (diffDays <= 31) {
        return Array.from({ length: diffDays }).map((_, i) => {
          const d = new Date(sDate.getTime() + (i * 1000 * 60 * 60 * 24));
          const dayStr = d.toISOString().slice(0, 10);
          const txs = monthTransactions.filter(t => t.date.startsWith(dayStr));
          const inc = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
          const exp = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
          const csh = txs.filter(t => t.type === 'cash').reduce((sum, t) => sum + t.amount, 0);
          return {
            name: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            income: inc,
            expenses: exp,
            cash: csh
          };
        });
      } else {
         // Group by month if range is large
         const grouped: any = {};
         monthTransactions.forEach(t => {
            const monthStr = t.date.slice(0, 7);
            if (!grouped[monthStr]) grouped[monthStr] = { name: monthStr, income: 0, expenses: 0, cash: 0 };
            if (t.type === 'income') grouped[monthStr].income += t.amount;
            if (t.type === 'expense') grouped[monthStr].expenses += t.amount;
            if (t.type === 'cash') grouped[monthStr].cash += t.amount;
         });
         return Object.values(grouped).sort((a: any, b: any) => a.name.localeCompare(b.name)).map((g: any) => {
            const [y, m] = g.name.split('-');
            const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
            return {
               ...g,
               name: dateObj.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
            };
         });
      }
    }
  };
  
  const chartData = getChartData();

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
      setFilterType('year');
      setSelectedYear(currentYearStr);
      return;
    }
    if (filterType === 'year') {
      setSelectedYear((parseInt(selectedYear) - 1).toString());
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
    if (filterType === 'year') {
      setSelectedYear((parseInt(selectedYear) + 1).toString());
      return;
    }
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
    if (filterType === 'year') return selectedYear;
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
      <div className="hidden">
         <div className="space-y-0.5">
            <h2 className="text-xl md:text-3xl font-black text-surface-900 tracking-tight leading-none">Financial Report</h2>
         </div>
         
         {/* Beautiful highly-visible prominent Interactive calendar controller */}
         <div className="relative flex flex-wrap items-center gap-2 sm:gap-3" ref={calendarRef}>
           <span className="text-[10px] font-black tracking-widest text-[#a855f7] dark:text-blue-400 uppercase hidden md:inline-block">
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
               className="flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wide transition-all bg-[#a855f7] text-white shadow-md hover:bg-[#9333ea] active:scale-95"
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
                     onClick={() => setFilterType('year')}
                     className={cn(
                       "flex-1 py-1.5 rounded-xl transition-all text-center",
                       filterType === 'year'
                         ? "bg-white dark:bg-surface-900 text-[#a855f7] dark:text-blue-400 shadow-sm font-black"
                         : "text-surface-500 hover:text-surface-800 dark:hover:text-surface-205"
                     )}
                   >
                     Yearly
                   </button>
                   <button
                     type="button"
                     onClick={() => setFilterType('month')}
                     className={cn(
                       "flex-1 py-1.5 rounded-xl transition-all text-center",
                       filterType === 'month'
                         ? "bg-white dark:bg-surface-900 text-[#a855f7] dark:text-blue-400 shadow-sm font-black"
                         : "text-surface-500 hover:text-surface-800 dark:hover:text-surface-205"
                     )}
                   >
                     Monthly
                   </button>
                   <button
                     type="button"
                     onClick={() => setFilterType('range')}
                     className={cn(
                       "flex-1 py-1.5 rounded-xl transition-all text-center",
                       filterType === 'range'
                         ? "bg-white dark:bg-surface-900 text-[#a855f7] dark:text-blue-400 shadow-sm font-black"
                         : "text-surface-500 hover:text-surface-800 dark:hover:text-surface-205"
                     )}
                   >
                     Custom
                   </button>
                 </div>

                 {filterType === 'year' ? (
                   <>
                     {/* Yearly view selector */}
                     <div className="flex items-center justify-between mb-3 border-b border-surface-150 dark:border-surface-805 pb-3 animate-fadeIn">
                       <button 
                         onClick={() => setSelectedYear((parseInt(selectedYear) - 1).toString())}
                         className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 rounded-md transition-colors"
                       >
                         <ChevronLeft size={16} />
                       </button>
                       <span className="text-sm font-black text-surface-900 dark:text-white tracking-wider font-sans">
                         {selectedYear}
                       </span>
                       <button 
                         onClick={() => setSelectedYear((parseInt(selectedYear) + 1).toString())}
                         className="p-1 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-600 hover:text-surface-950 rounded-md transition-colors"
                       >
                         <ChevronRight size={16} />
                       </button>
                     </div>
                     <div className="grid grid-cols-3 gap-2 animate-fadeIn">
                        {monthsList.map((m) => {
                          const monthStr = `${selectedYear}-${m.value}`;
                          const txInMonth = transactions.filter(t => t.date.startsWith(monthStr));
                          const expenseSum = txInMonth.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
                          const hasData = txInMonth.length > 0;
                          return (
                            <button
                              key={m.value}
                              onClick={() => {
                                setSelectedMonth(monthStr);
                                setFilterType('month');
                                setCalendarYear(parseInt(selectedYear, 10));
                                setIsCalendarOpen(false);
                              }}
                              className={cn(
                                "flex flex-col items-center justify-between py-2 px-1.5 rounded-xl border text-center transition-all relative group/month",
                                hasData
                                  ? "bg-surface-50 dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-900 hover:bg-surface-100 hover:border-surface-300"
                                  : "bg-surface-50/40 dark:bg-surface-850/40 border-transparent text-surface-400 hover:bg-surface-100"
                              )}
                            >
                              <span className="text-[11px] font-extrabold tracking-wide">{m.name}</span>
                              {hasData ? (
                                <span className="text-[8px] font-mono mt-1 font-semibold text-danger">
                                  -{formatCurrency(expenseSum, settings.currency).split('.')[0]}
                                </span>
                              ) : (
                                <span className="text-[7px] text-surface-400 dark:text-surface-500 mt-1 font-bold">no rx</span>
                              )}
                            </button>
                          );
                        })}
                     </div>
                   </>
                 ) : filterType === 'month' ? (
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
                         const isCurrentMonth = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === monthKey; })();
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
                                 ? "bg-[#a855f7] border-[#a855f7] text-white shadow-md shadow-primary/10"
                                 : isCurrentMonth
                                   ? "bg-primary/5 dark:bg-primary/15 border-primary/20 text-[#a855f7] hover:bg-primary/10"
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
                               <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#a855f7]" />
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
                         const isToday = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === dStr; })();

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
                                 ? "bg-[#a855f7] text-white shadow-sm z-10 font-black scale-105"
                                 : isInRange
                                   ? "bg-primary/10 text-[#a855f7] dark:bg-primary/20 hover:bg-primary/15 font-black"
                                   : "text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
                             )}
                           >
                             <span>{dayNum}</span>
                             {isToday && !isStart && !isEnd && (
                               <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#a855f7]" />
                             )}
                           </button>
                         );
                       })}
                     </div>

                     {/* Explicit Current Date Selection range stats */}
                     <div className="text-[10px] text-surface-500 font-extrabold text-center pt-1 italic font-mono flex flex-col gap-0.5 justify-center">
                       <span>Range selection:</span>
                       <span className="text-[#a855f7] dark:text-blue-400 font-black not-italic block">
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
                       if (filterType === 'year') {
                         setSelectedYear(currentYearStr);
                       } else if (filterType === 'month') {
                         setSelectedMonth(currentMonthStr);
                         setCalendarYear(new Date().getFullYear());
                       } else {
                         const todayStr = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
                         const firstDayOfCurrentMonth = `${currentMonthStr}-01`;
                         setStartDateStr(firstDayOfCurrentMonth);
                         setEndDateStr(todayStr);
                         setCalendarMonth(new Date().getMonth());
                         setCalendarYear(new Date().getFullYear());
                       }
                       setIsCalendarOpen(false);
                     }}
                     className="py-1.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider text-center bg-primary/15 hover:bg-primary/20 text-[#a855f7] border-transparent transition-all"
                   >
                     {filterType === 'year' ? 'Current Year' : 'Current Month'}
                   </button>
                 </div>

                 {/* Solid premium Close & Apply action button */}
                 <button
                   type="button"
                   onClick={() => setIsCalendarOpen(false)}
                   className="w-full mt-2.5 py-1.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest bg-[#a855f7] hover:bg-[#9333ea] text-white transition-all shadow-md active:scale-95 text-center flex items-center justify-center gap-1.5"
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
      <div id="financial-summary-layout" className="space-y-4">
        {/* Blue Header Section */}
        <div className="bg-[#386df6] -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 px-4 sm:px-6 pt-6 sm:pt-10 pb-16 sm:pb-24 rounded-b-[32px] sm:rounded-b-[40px] text-white">
           <div className="flex items-center justify-between mb-6 sm:mb-10 max-w-2xl mx-auto">
              <div className="flex items-center gap-1.5 sm:gap-2 font-bold text-[15px] sm:text-[17px] tracking-wide">
                 <Calendar size={18} className="sm:w-5 sm:h-5 text-white/90" />
                 <span>{formatMonthLabel()}</span>
              </div>

              <div className="flex items-center gap-1 sm:gap-2">
                 <button onClick={handlePrevMonth} className="p-1.5 sm:p-2 hover:bg-white/10 rounded-full transition-colors">
                    <ChevronLeft size={20} className="sm:w-6 sm:h-6 text-white/90" />
                 </button>
                 <button onClick={handleNextMonth} disabled={filterType === 'all'} className="p-1.5 sm:p-2 hover:bg-white/10 rounded-full transition-colors">
                    <ChevronRight size={20} className="sm:w-6 sm:h-6 text-white/90" />
                 </button>
              </div>
           </div>
           
           <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-[32px] font-bold tracking-tight tabular-nums mb-0.5 sm:mb-1">
                 {balance >= 0 ? '+' : ''}{formatCurrency(balance, settings.currency).replace(/\.\d+$/, '')}
              </h2>
              <p className="text-blue-100/90 font-medium text-xs sm:text-sm">Total Balance</p>
           </div>
        </div>

        {/* Overlapping Summary Cards */}
        <div className="px-4 sm:px-6 -mt-12 sm:-mt-16 relative z-10 max-w-2xl mx-auto">
           <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <div className="bg-surface-100 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.1)] border border-surface-200 flex flex-col justify-between">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0 mb-1 sm:mb-0">
                    <p className="text-[#10b981] font-bold text-[10px] sm:text-sm">Income</p>
                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 flex items-center justify-center shrink-0 hidden sm:flex">
                       <ArrowUpRight size={12} className="sm:w-4 sm:h-4" strokeWidth={3} />
                    </div>
                 </div>
                 <h3 className="text-[13px] sm:text-2xl font-bold text-surface-900 tracking-tight truncate">{formatCurrency(totalIncome, settings.currency).replace(/\.\d+$/, '')}</h3>
                 <p className="text-[9px] sm:text-[10px] font-medium text-surface-400 mt-0.5 sm:mt-2">
                    {monthTransactions.filter(t => t.type === 'income').length} Txns
                 </p>
              </div>

              <div className="bg-surface-100 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.1)] border border-surface-200 flex flex-col justify-between">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0 mb-1 sm:mb-0">
                    <p className="text-[#386df6] font-bold text-[10px] sm:text-sm">Cash</p>
                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500 flex items-center justify-center shrink-0 hidden sm:flex">
                       <CreditCard size={12} className="sm:w-4 sm:h-4" strokeWidth={3} />
                    </div>
                 </div>
                 <h3 className="text-[13px] sm:text-2xl font-bold text-surface-900 tracking-tight truncate">{formatCurrency(totalCash, settings.currency).replace(/\.\d+$/, '')}</h3>
                 <p className="text-[9px] sm:text-[10px] font-medium text-surface-400 mt-0.5 sm:mt-2">
                    {monthTransactions.filter(t => t.type === 'cash').length} Txns
                 </p>
              </div>
              
              <div className="bg-surface-100 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_15px_40px_-10px_rgba(0,0,0,0.1)] border border-surface-200 flex flex-col justify-between">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0 mb-1 sm:mb-0">
                    <p className="text-rose-500 font-bold text-[10px] sm:text-sm">Expenses</p>
                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 flex items-center justify-center shrink-0 hidden sm:flex">
                       <TrendingDown size={12} className="sm:w-4 sm:h-4" strokeWidth={3} />
                    </div>
                 </div>
                 <h3 className="text-[13px] sm:text-2xl font-bold text-surface-900 tracking-tight truncate">{formatCurrency(totalExpenses, settings.currency).replace(/\.\d+$/, '')}</h3>
                 <p className="text-[9px] sm:text-[10px] font-medium text-surface-400 mt-0.5 sm:mt-2">
                    {monthTransactions.filter(t => t.type === 'expense').length} Txns
                 </p>
              </div>
           </div>
        </div>

        {/* Comparison Chart */}
        <div className="px-4 sm:px-6 max-w-2xl mx-auto mt-4 sm:mt-6">
           <div className="bg-surface-100 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_5px_20px_-10px_rgba(0,0,0,0.05)] border border-surface-200">
              <h3 className="text-base sm:text-lg font-bold text-surface-900 tracking-tight mb-3 sm:mb-4">Comparison Chart</h3>
              <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4 sm:mb-6">
                 <span className="bg-[#10b981] text-white text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">Income</span>
                 <span className="bg-[#386df6] text-white text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">Cash</span>
                 <span className="bg-[#ef4444] text-white text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">Expenses</span>
              </div>
              
              <div className="h-[180px] sm:h-[200px] w-full relative">
                 {isMounted && (
                   <ResponsiveContainer width="100%" height="100%">
                     <LineChart 
                       data={chartData} 
                       margin={{ top: 5, right: 5, left: -25, bottom: 0 }}
                       onClick={(e: any) => {
                         if ((filterType === 'year' || filterType === 'all') && e && e.activePayload && e.activePayload.length > 0) {
                           const payload = e.activePayload[0].payload;
                           if (payload && payload.fullDateStr) {
                             setSelectedMonth(payload.fullDateStr);
                             setFilterType('month');
                             setCalendarYear(parseInt(payload.fullDateStr.split('-')[0], 10));
                           }
                         }
                       }}
                       style={{ cursor: (filterType === 'year' || filterType === 'all') ? 'pointer' : 'default' }}
                     >
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                       <XAxis 
                         dataKey="name" 
                         axisLine={false} 
                         tickLine={false} 
                         tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 500 }}
                         dy={10}
                         minTickGap={20}
                         interval="preserveStartEnd"
                       />
                       <YAxis 
                         axisLine={false} 
                         tickLine={false} 
                         tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }}
                         tickFormatter={(value) => value > 0 ? `${value / 1000}k` : '0'}
                       />
                       <Tooltip 
                         contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', padding: '8px 12px' }}
                         itemStyle={{ fontSize: '11px', fontWeight: 700 }}
                         labelStyle={{ fontSize: '10px', color: '#64748b', marginBottom: '4px', fontWeight: 600 }}
                         formatter={(value: number) => formatCurrency(value, settings.currency)}
                       />
                       <Line 
                         type="natural" 
                         dataKey="income" 
                         stroke="#10b981" 
                         strokeWidth={2.5}
                         dot={false}
                         activeDot={{ r: 5, strokeWidth: 2, fill: '#fff', stroke: '#10b981' }}
                       />
                       <Line 
                         type="natural" 
                         dataKey="cash" 
                         stroke="#386df6" 
                         strokeWidth={2.5}
                         dot={false}
                         activeDot={{ r: 5, strokeWidth: 2, fill: '#fff', stroke: '#386df6' }}
                       />
                       <Line 
                         type="natural" 
                         dataKey="expenses" 
                         stroke="#ef4444" 
                         strokeWidth={2.5}
                         dot={false}
                         activeDot={{ r: 5, strokeWidth: 2, fill: '#fff', stroke: '#ef4444' }}
                       />
                     </LineChart>
                   </ResponsiveContainer>
                 )}
              </div>
           </div>
        </div>
      </div>

      {/* COMPREHENSIVE CATEGORY REPORT CHART & ANALYSIS (HIDDEN) */}
      <div className="w-full hidden">
        <section id="category-distribution-analysis" className="card-professional !p-4 md:!p-6 transition-shadow hover:shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-5 gap-3 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <PieIcon size={18} />
              </div>
              <h3 className="font-extrabold text-surface-900 text-lg tracking-tight">Category Report</h3>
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

      <AnimatePresence>
        {isModalOpen && (
          <TransactionModal 
            onClose={() => {
              setIsModalOpen(false);
              setSelectedTransaction(undefined);
            }} 
            transaction={selectedTransaction}
          />
        )}
      </AnimatePresence>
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
