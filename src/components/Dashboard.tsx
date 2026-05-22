import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  ArrowDownRight, 
  PieChart as PieIcon,
  Calendar,
  AlertTriangle,
  Lightbulb,
  Target
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { getMonthReview, detectAnomalies } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

export function Dashboard() {
  const { transactions, categories, recurring, settings } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [anomalies, setAnomalies] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const monthTransactions = transactions.filter(t => t.date.startsWith(selectedMonth));
  
  const totalIncome = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

  // Pie chart data
  const categorySpending = categories.map(cat => {
    const amount = monthTransactions
      .filter(t => t.category === cat.name && t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    return { name: cat.name, value: amount, color: cat.color };
  }).filter(c => c.value > 0);

  // Available months for selector
  const availableMonths = Array.from(new Set(transactions.map(t => t.date.slice(0, 7)))).sort().reverse();
  if (!availableMonths.includes(new Date().toISOString().slice(0, 7))) {
    availableMonths.unshift(new Date().toISOString().slice(0, 7));
  }

  // Bar chart data for last 6 months
  const last6Months = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const m = d.toISOString().slice(0, 7);
    const monthTx = transactions.filter(t => t.date.startsWith(m));
    return {
      month: d.toLocaleDateString('default', { month: 'short' }),
      income: monthTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
      expense: monthTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    };
  }).reverse();

  // Bills due in next 7 days
  const upcomingBills = recurring.filter(r => {
    const daysUntil = Math.ceil((new Date(r.nextDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
    return daysUntil >= 0 && daysUntil <= 7;
  });

  useEffect(() => {
    const fetchAI = async () => {
      // Check cache first
      const dataHash = `${selectedMonth}-${transactions.length}`;
      const cached = localStorage.getItem(`ai-insights-${dataHash}`);
      if (cached) {
        const { review, unusual } = JSON.parse(cached);
        setAiInsights(review);
        setAnomalies(unusual);
        return;
      }

      setLoadingAI(true);
      try {
        const [review, unusual] = await Promise.all([
          getMonthReview(selectedMonth, { transactions, categories, settings } as any).catch(err => {
            if (err.message?.includes('quota') || err.message?.includes('429')) return "AI usage limit reached. Summary unavailable for now.";
            return "Failed to load summary.";
          }),
          detectAnomalies(transactions).catch(err => {
            if (err.message?.includes('quota') || err.message?.includes('429')) return "AI limit reached.";
            return null;
          })
        ]);
        setAiInsights(review);
        setAnomalies(unusual);
        
        // Cache if successful and not a generic "limit reached" message
        if (review && !review.includes('limit reached')) {
          localStorage.setItem(`ai-insights-${dataHash}`, JSON.stringify({ review, unusual }));
        }
      } catch (error) {
        console.error("AI Insights failed:", error);
      } finally {
        setLoadingAI(false);
      }
    };
    if (transactions.length > 5) fetchAI();
  }, [selectedMonth, transactions.length]);

  const lastMonth = new Date(selectedMonth);
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const lastMonthStr = lastMonth.toISOString().slice(0, 7);
  const lastMonthTransactions = transactions.filter(t => t.date.startsWith(lastMonthStr));
  
  const lastMonthIncome = lastMonthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const lastMonthExpenses = lastMonthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? '+100%' : '0%';
    const diff = ((current - previous) / previous) * 100;
    return `${diff > 0 ? '+' : ''}${diff.toFixed(0)}% ${diff > 0 ? '↑' : '↓'}`;
  };

  const incomeTrend = calculateTrend(totalIncome, lastMonthIncome);
  const expenseTrend = calculateTrend(totalExpenses, lastMonthExpenses);

  return (
    <div id="dashboard-view" className="space-y-8 pb-12">
      {/* Header with Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 md:gap-6">
         <div className="space-y-1">
            <h2 className="text-2xl md:text-4xl font-black text-surface-900 tracking-tight leading-tight">Financial Intelligence</h2>
            <p className="text-[10px] md:text-[11px] font-bold text-surface-500 uppercase tracking-widest">Real-time spending & revenue intelligence</p>
         </div>
         <div className="relative group w-full sm:w-auto">
            <select 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="input-standard w-full sm:min-w-[220px] appearance-none pr-10 cursor-pointer text-xs md:text-sm font-bold h-11 md:h-12"
            >
              {availableMonths.map(m => (
                <option key={m} value={m}>
                  {new Date(m).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </option>
              ))}
            </select>
            <Calendar size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
         </div>
      </div>

      {/* Summary Cards */}
      <div id="summary-cards-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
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
        <div id="card-upcoming-bills" className="bg-primary p-5 md:p-6 rounded-2xl text-surface-50 shadow-lg flex flex-col justify-between relative overflow-hidden sm:col-span-2 lg:col-span-1 min-h-[140px]">
          <div className="absolute top-0 right-0 w-24 h-24 bg-surface-50/10 blur-2xl rounded-full -mr-12 -mt-12" />
          <div className="relative z-10">
            <p className="text-surface-50/60 text-[9px] font-bold uppercase tracking-wider mb-2">Upcoming Payments</p>
            <div className="space-y-2">
              {upcomingBills.slice(0, 2).map((bill) => (
                <div key={bill.id} id={`bill-row-${bill.id}`} className="flex justify-between items-center text-[11px]">
                  <span className="text-surface-50/90 font-bold truncate max-w-[120px]">{bill.name}</span>
                  <span className="font-extrabold tabular-nums">{formatCurrency(bill.amount, settings.currency)}</span>
                </div>
              ))}
              {upcomingBills.length === 0 && <p className="text-[10px] text-surface-50/50 font-medium italic">No pending payments</p>}
            </div>
          </div>
          <div className="pt-3 border-t border-surface-50/10 mt-3 flex justify-between items-center relative z-10">
            <span className="text-[8px] font-bold uppercase tracking-widest text-surface-50/60 ">Pipeline Status</span>
            <ArrowUpRight size={12} className="text-surface-50/60" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Charts Row */}
        <div className="lg:col-span-8 space-y-6">
          <section id="chart-spending-trends" className="card-professional !p-5 md:!p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div className="space-y-0.5">
                <h3 className="font-bold text-surface-900 text-xl tracking-tight">Spending Trends</h3>
                <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">Historical LTM Analysis</p>
              </div>
              <div className="bg-surface-200 p-1 rounded-xl flex border border-surface-300 w-full md:w-auto">
                <button className="flex-1 md:flex-none px-4 py-1.5 bg-surface-100 text-surface-900 text-[10px] font-bold uppercase tracking-wider rounded-lg shadow-sm">Analysis</button>
                <button className="flex-1 md:flex-none px-4 py-1.5 text-surface-500 text-[10px] font-bold uppercase tracking-wider rounded-lg">Forecast</button>
              </div>
            </div>
            <div className="h-[280px] md:h-[350px] w-full min-w-0">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <BarChart data={last6Months}>
                    <XAxis 
                      dataKey="month" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 9, fill: 'var(--color-surface-400)', fontWeight: 700 }} 
                      dy={10} 
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 9, fill: 'var(--color-surface-400)', fontWeight: 700 }} 
                    />
                    <Tooltip 
                      cursor={{ fill: 'var(--color-surface-200)', radius: 6 }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '10px', background: 'var(--color-surface-100)' }}
                      itemStyle={{ fontSize: '10px', fontWeight: '700' }}
                      labelStyle={{ fontSize: '9px', color: 'var(--color-surface-500)', marginBottom: '6px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    />
                    <Bar dataKey="income" fill="var(--color-primary)" radius={[4, 4, 0, 0]} barSize={24} />
                    <Bar dataKey="expense" fill="var(--color-surface-300)" radius={[4, 4, 0, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <section className="card-professional !p-5 md:!p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                  <PieIcon size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-surface-900 text-base tracking-tight">Category Mix</h3>
                  <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider">Weight Distribution</p>
                </div>
              </div>
              <div className="h-[240px] md:h-[280px] relative min-w-0">
                {isMounted && (
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <PieChart>
                      <Pie
                        data={categorySpending}
                        innerRadius="75%"
                        outerRadius="95%"
                        paddingAngle={4}
                        cornerRadius={6}
                        dataKey="value"
                      >
                        {categorySpending.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '10px', background: 'var(--color-surface-200)' }}
                        itemStyle={{ fontSize: '10px', fontWeight: 700 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[8px] text-surface-500 font-bold uppercase tracking-wider mb-0.5">Total</span>
                  <span className="text-xl md:text-2xl font-black text-surface-900">-{formatCurrency(totalExpenses, settings.currency).split('.')[0]}</span>
                </div>
              </div>
            </section>

            <section className="card-professional !p-5 md:!p-8 flex flex-col justify-between">
              <div className="mb-6">
                <h4 className="font-bold text-surface-900 text-base tracking-tight">Efficiency</h4>
                <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider">Actual Surplus</p>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-[9px] font-bold text-surface-500 uppercase tracking-wider">Savings Rate</span>
                    <span className="text-lg font-black text-surface-900 tabular-nums">{savingsRate.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-surface-200 h-2.5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(savingsRate, 100)}%` }}
                      className="bg-primary h-full rounded-full"
                    />
                  </div>
                </div>
                <div className="p-4 bg-surface-200 rounded-xl border border-surface-300">
                  <p className="text-[11px] text-surface-700 font-bold leading-relaxed italic">
                    "{savingsRate >= 20 
                      ? "Healthy savings rate. Your buffer is expanding at a sustainable level." 
                      : "Action recommended: Savings rate is below target. Analyze recurring costs."}"
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* AI and Side Columns */}
        <div className="lg:col-span-4 space-y-6">
          <motion.div 
            className="card-professional bg-surface-900 text-surface-100 border-none shadow-xl flex flex-col h-full min-h-[350px] relative overflow-hidden !p-6"
          >
             <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 blur-[80px] -mr-24 -mt-24" />
             <div className="flex items-center justify-between mb-6 relative z-10">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-surface-100/10 rounded-xl flex items-center justify-center text-surface-100 border border-surface-100/10">
                      <Lightbulb size={20} />
                   </div>
                   <div>
                      <h3 className="font-bold text-sm">Financial Advisor</h3>
                      <p className="text-[9px] text-success font-black uppercase tracking-wider">Analysis Live</p>
                   </div>
                </div>
             </div>

             <div className="flex-1 overflow-y-auto pr-2 relative z-10 scrollbar-hide">
                {loadingAI ? (
                  <div className="space-y-4 py-2">
                    <div className="h-3 bg-surface-50/10 rounded w-full animate-pulse"></div>
                    <div className="h-3 bg-surface-50/10 rounded w-5/6 animate-pulse"></div>
                    <div className="h-3 bg-surface-50/10 rounded w-4/6 animate-pulse"></div>
                  </div>
                ) : aiInsights ? (
                  <div className="text-[13px] text-surface-100 leading-relaxed font-medium">
                     <div className="markdown-body !text-inherit !space-y-4">
                        <ReactMarkdown>{aiInsights}</ReactMarkdown>
                     </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center opacity-40">
                    <Target size={32} strokeWidth={1} />
                    <p className="text-[10px] font-bold mt-4 uppercase tracking-widest">Waiting for data...</p>
                  </div>
                )}
             </div>

             {anomalies && (
               <div className="mt-6 p-4 bg-surface-100/5 rounded-xl border border-surface-100/10 flex gap-3 relative z-10">
                  <AlertTriangle size={14} className="text-warning shrink-0" />
                  <p className="text-[10px] text-surface-400 font-bold leading-normal">
                    {anomalies}
                  </p>
               </div>
             )}
          </motion.div>
          
          <div className="card-professional flex flex-col !p-5 md:!p-6">
             <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-bold text-surface-900 text-lg tracking-tight">Activity</h3>
                  <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider">Entries</p>
                </div>
             </div>
             <div className="space-y-2">
                {transactions.slice(0, 5).map(t => (
                  <div key={t.id} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-surface-200 border border-transparent transition-all group">
                     <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black text-white shadow-sm" style={{ backgroundColor: categories.find(c => c.name === t.category)?.color || '#94a3b8' }}>
                           {t.category[0]}
                        </div>
                        <div className="min-w-0">
                           <p className="text-xs font-bold text-surface-900 leading-none truncate max-w-[100px] md:max-w-[140px]">{t.notes || t.category}</p>
                           <p className="text-[9px] text-surface-500 font-bold mt-1 uppercase">{new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                        </div>
                     </div>
                     <p className={cn(
                       "text-xs font-black tabular-nums tracking-tight shrink-0",
                       t.type === 'income' ? 'text-success' : 'text-surface-900'
                     )}>
                       {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, settings.currency).split('.')[0]}
                     </p>
                  </div>
                ))}
             </div>
          </div>
        </div>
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
