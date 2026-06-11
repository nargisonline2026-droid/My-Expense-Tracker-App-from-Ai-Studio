import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  PieChart as PieIcon,
  Calendar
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
import { motion } from 'motion/react';

export function Dashboard() {
  const { transactions, categories, settings } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  // Default select "all" month for report view
  const [selectedMonth, setSelectedMonth] = useState('all');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const monthTransactions = selectedMonth === 'all'
    ? transactions
    : transactions.filter(t => t.date.startsWith(selectedMonth));
  
  const totalIncome = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;

  // Pie chart data and distribution stats sorted by amount descending
  const categorySpending = categories.map(cat => {
    const expenses = monthTransactions.filter(t => t.category === cat.name && t.type === 'expense');
    const amount = expenses.reduce((sum, t) => sum + t.amount, 0);
    return { name: cat.name, value: amount, color: cat.color, count: expenses.length };
  })
  .filter(c => c.value > 0)
  .sort((a, b) => b.value - a.value);

  // Available months for selector
  const availableMonths = Array.from(new Set(transactions.map(t => t.date.slice(0, 7)))).sort().reverse();
  if (!availableMonths.includes(new Date().toISOString().slice(0, 7))) {
    availableMonths.unshift(new Date().toISOString().slice(0, 7));
  }

  // Calculate trends relative to last month only if selectedMonth is not "all"
  let incomeTrend = null;
  let expenseTrend = null;

  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? '+100%' : '0%';
    const diff = ((current - previous) / previous) * 100;
    return `${diff > 0 ? '+' : ''}${diff.toFixed(0)}% ${diff > 0 ? '↑' : '↓'}`;
  };

  if (selectedMonth !== 'all') {
    const lastMonth = new Date(selectedMonth);
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const lastMonthStr = lastMonth.toISOString().slice(0, 7);
    const lastMonthTransactions = transactions.filter(t => t.date.startsWith(lastMonthStr));
    
    const lastMonthIncome = lastMonthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const lastMonthExpenses = lastMonthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    incomeTrend = calculateTrend(totalIncome, lastMonthIncome);
    expenseTrend = calculateTrend(totalExpenses, lastMonthExpenses);
  }

  // Locale formatted date details
  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div id="dashboard-view" className="space-y-4 md:space-y-5 pb-6">
      {/* Header with Month Selector and Locale Date */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 md:gap-4">
         <div className="space-y-0.5">
            <h2 className="text-xl md:text-3xl font-black text-surface-900 tracking-tight leading-none">Financial Intelligence</h2>
            <p className="text-xs font-semibold text-surface-500 font-sans tracking-wide mt-1.5">
               {formattedToday}
            </p>
         </div>
         <div className="relative group w-full sm:w-auto">
            <select 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="input-standard w-full sm:min-w-[220px] appearance-none pr-10 cursor-pointer text-xs md:text-sm font-bold h-10 md:h-11"
            >
              <option value="all">All Months</option>
              {availableMonths.map(m => (
                <option key={m} value={m}>
                   {new Date(m).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </option>
              ))}
            </select>
            <Calendar size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
         </div>
      </div>

      {/* Summary Cards */}
      <div id="summary-cards-grid" className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        <StatCard 
          id="stat-income"
          title="Total Revenue" 
          amount={totalIncome} 
          icon={TrendingUp} 
          color="text-success" 
          bgColor="bg-success/5"
          trend={incomeTrend}
        />
        <StatCard 
          id="stat-expenses"
          title="Total Expenses" 
          amount={totalExpenses} 
          icon={TrendingDown} 
          color="text-danger" 
          bgColor="bg-danger/5"
          trend={expenseTrend} 
        />
        <StatCard 
          id="stat-savings"
          title="Net Cash Flow" 
          amount={balance} 
          icon={ArrowUpRight} 
          color="text-primary" 
          bgColor="bg-primary/5"
          isNeutral
        />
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
              <span className="text-[9px] font-black text-surface-400 uppercase tracking-widest leading-none">Total Classified Outflows</span>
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
