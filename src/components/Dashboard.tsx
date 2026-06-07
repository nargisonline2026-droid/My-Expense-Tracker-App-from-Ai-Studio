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
  ReceiptText, 
  DollarSign, 
  Users, 
  Calculator as CalcIcon, 
  Repeat, 
  ArrowRightLeft, 
  Settings as SettingsIcon, 
  Plus, 
  Sparkles, 
  BookOpen, 
  Wallet,
  CheckCircle2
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
import { getCurrencyInfo } from '../lib/currencies';
import ReactMarkdown from 'react-markdown';

export function Dashboard() {
  const { transactions, categories, recurring, settings, addTransaction, addToast } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [anomalies, setAnomalies] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  // Local states for Fast Transaction Logger (manual entry form)
  const [fastType, setFastType] = useState<'expense' | 'income'>('expense');
  const [fastAmount, setFastAmount] = useState('');
  const [fastCategory, setFastCategory] = useState('');
  const [fastNotes, setFastNotes] = useState('');
  const [fastDate, setFastDate] = useState(new Date().toISOString().split('T')[0]);
  const [fastSubmitting, setFastSubmitting] = useState(false);

  useEffect(() => {
    if (categories && categories.length > 0 && !fastCategory) {
      setFastCategory(categories[0].name);
    }
  }, [categories, fastCategory]);

  const handleFastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fastAmount || isNaN(Number(fastAmount)) || Number(fastAmount) <= 0) {
      addToast('Please enter a valid numeric amount', 'error', 3000, 'Invalid Input');
      return;
    }
    if (!fastCategory) {
      addToast('Please select a category', 'error', 3000, 'Invalid Category');
      return;
    }
    setFastSubmitting(true);
    try {
      const data = {
        date: fastDate,
        amount: Number(fastAmount),
        category: fastCategory,
        notes: fastNotes.trim(),
        type: fastType,
        memberId: settings.members[0]?.id || 'default',
        paidById: settings.members[0]?.id || 'default',
        currency: settings.lastUsedCurrency || settings.currency || 'USD',
        tags: [],
        taxRateId: '',
        taxAmount: 0,
        comments: [],
      };
      await addTransaction(data);
      addToast(
        `Successfully logged ${formatCurrency(data.amount, settings.currency)} to ${data.category}!`,
        'success',
        3000,
        'Transaction Recorded'
      );
      // Reset form
      setFastAmount('');
      setFastNotes('');
      setFastDate(new Date().toISOString().split('T')[0]);
    } catch (err) {
      console.error(err);
      addToast('Failed to record transaction', 'error', 3000, 'Logging Failed');
    } finally {
      setFastSubmitting(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const monthTransactions = transactions.filter(t => t.date.startsWith(selectedMonth));
  
  const totalIncome = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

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

      {/* Interactive Hub: Fast Transaction Logger & Explore Feature Suite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">
        {/* Fast Transaction Logger Card */}
        <div id="fast-logger-card" className="lg:col-span-5 card-professional flex flex-col justify-between border-surface-250 relative overflow-hidden !p-6">
           <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-[50px] -mr-16 -mt-16 pointer-events-none" />
           <div className="space-y-4">
              <div>
                 <div className="flex items-center gap-2">
                    <span className="p-2 bg-primary/10 rounded-xl text-primary flex items-center justify-center">
                       <Wallet size={16} />
                    </span>
                    <h3 className="font-bold text-surface-900 text-lg tracking-tight">Fast Logger</h3>
                 </div>
                 <p className="text-[10px] uppercase tracking-wider font-extrabold text-surface-400 mt-1.5 leading-none">Record manual ledger entries instantly</p>
              </div>

              <form onSubmit={handleFastSubmit} className="space-y-3">
                 {/* Type selection: Expense / Income */}
                 <div className="grid grid-cols-2 gap-2 bg-surface-150 p-1 rounded-xl border border-surface-200">
                    <button
                       type="button"
                       onClick={() => setFastType('expense')}
                       className={cn(
                          "py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer",
                          fastType === 'expense' 
                             ? "bg-danger text-white shadow-md shadow-danger/10" 
                             : "text-surface-500 hover:text-surface-900"
                       )}
                    >
                       Expense
                    </button>
                    <button
                       type="button"
                       onClick={() => setFastType('income')}
                       className={cn(
                          "py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer",
                          fastType === 'income' 
                             ? "bg-success text-white shadow-md shadow-success/10" 
                             : "text-surface-500 hover:text-surface-900"
                       )}
                    >
                       Income
                    </button>
                 </div>

                 {/* Amount Input */}
                 <div className="space-y-1">
                    <label className="text-[9px] font-bold text-surface-500 uppercase tracking-widest block">Value</label>
                    <div className="relative">
                       <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-extrabold text-sm">
                          {getCurrencyInfo(settings.currency || 'USD').symbol}
                       </span>
                       <input
                          type="number"
                          step="any"
                          required
                          value={fastAmount}
                          onChange={(e) => setFastAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full pl-10 pr-4 py-3 bg-surface-50 border border-surface-200 rounded-xl text-sm font-bold text-surface-900 focus:border-primary focus:bg-surface-150 transition-all focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-surface-300"
                       />
                    </div>
                 </div>

                 {/* Row of Category & Date */}
                 <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                       <label className="text-[9px] font-bold text-surface-500 uppercase tracking-widest block">Category</label>
                       <select
                          value={fastCategory}
                          onChange={(e) => setFastCategory(e.target.value)}
                          className="w-full px-3 py-3 bg-surface-50 border border-surface-200 rounded-xl text-xs font-bold text-surface-900 focus:border-primary focus:bg-surface-150 focus:outline-none focus:ring-1 focus:ring-primary"
                       >
                          {categories.map(c => (
                             <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                       </select>
                    </div>

                    <div className="space-y-1">
                       <label className="text-[9px] font-bold text-surface-500 uppercase tracking-widest block">Date</label>
                       <input
                          type="date"
                          required
                          value={fastDate}
                          onChange={(e) => setFastDate(e.target.value)}
                          className="w-full px-3 py-2.5 bg-surface-50 border border-surface-200 rounded-xl text-xs font-bold text-surface-900 focus:border-primary focus:bg-surface-150 focus:outline-none focus:ring-1 focus:ring-primary"
                       />
                    </div>
                 </div>

                 {/* Notes / Merchant */}
                 <div className="space-y-1">
                    <label className="text-[9px] font-bold text-surface-500 uppercase tracking-widest block">Merchant / Notes</label>
                    <input
                       type="text"
                       value={fastNotes}
                       onChange={(e) => setFastNotes(e.target.value)}
                       placeholder="e.g. Starbucks, Rent Outlay"
                       className="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-xl text-xs font-bold text-surface-900 focus:border-primary focus:bg-surface-150 transition-all focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-surface-300"
                    />
                 </div>

                 <button
                    type="submit"
                    disabled={fastSubmitting}
                    className={cn(
                        "w-full mt-2 py-3 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-55 cursor-pointer shadow-md",
                        fastType === "expense"
                           ? "bg-danger hover:bg-danger/95 shadow-danger/10"
                           : "bg-success hover:bg-success/95 shadow-success/10"
                     )}
                 >
                    <Plus size={14} strokeWidth={2.5} />
                    {fastSubmitting ? 'Recording Entry...' : 'Acknowledge Record'}
                 </button>
              </form>
           </div>
        </div>

        {/* Explore Feature Suite Grid */}
        <div id="feature-grid-card" className="lg:col-span-7 card-professional flex flex-col justify-between border-surface-250 !p-6">
           <div className="space-y-4">
              <div>
                 <div className="flex items-center gap-2">
                    <span className="p-2 bg-primary/10 rounded-xl text-primary flex items-center justify-center">
                       <BookOpen size={16} />
                    </span>
                    <h3 className="font-bold text-surface-900 text-lg tracking-tight">Explore Modules</h3>
                 </div>
                 <p className="text-[10px] uppercase tracking-wider font-extrabold text-surface-400 mt-1.5 leading-none">Navigation grid to application features</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                 {[
                    { id: 'transactions', title: 'Ledger Records', desc: 'Statements list & filters', icon: ReceiptText, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                    { id: 'tax-calculation', title: 'Tax Calculator', desc: 'Progressive rate simulation', icon: CalcIcon, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                    { id: 'loan-manager', title: 'Loan Manager', desc: 'Borrowed & lent tallies', icon: Users, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                    { id: 'budgets', title: 'Budgets Bound', desc: 'Threshold spending rules', icon: TrendingUp, color: 'text-rose-500', bg: 'bg-rose-500/10' },
                    { id: 'goals', title: 'Savings Goals', desc: 'Secure target progression', icon: Target, color: 'text-sky-500', bg: 'bg-sky-500/10' },
                    { id: 'recurring', title: 'Liabilities Bills', desc: 'Subscriptions pipeline', icon: Repeat, color: 'text-violet-500', bg: 'bg-violet-500/10' },
                    { id: 'splits', title: 'Splits Expense', desc: 'Balance member tallies', icon: ArrowRightLeft, color: 'text-teal-500', bg: 'bg-teal-500/10' },
                    { id: 'currency-converter', title: 'Live Converter', desc: 'Real-time exchange rates', icon: DollarSign, color: 'text-pink-500', bg: 'bg-pink-500/10' },
                    { id: 'settings', title: 'Settings Core', desc: 'Backups, profile & values', icon: SettingsIcon, color: 'text-slate-500', bg: 'bg-slate-500/10' },
                 ].map(item => (
                    <button
                       key={item.id}
                       onClick={() => {
                          window.dispatchEvent(new CustomEvent('set-active-tab', { detail: item.id }));
                       }}
                       className="group text-left p-3.5 bg-surface-150 border border-surface-200 rounded-2xl hover:bg-surface-200 hover:border-surface-300 active:scale-[0.97] transition-all flex flex-col justify-between items-start gap-2.5 h-[105px] font-sans shadow-sm cursor-pointer"
                    >
                       <span className={cn("p-2 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110", item.bg, item.color)}>
                          <item.icon size={15} strokeWidth={2.5} />
                       </span>
                       <div className="min-w-0">
                          <h4 className="text-xs font-black text-surface-900 truncate leading-none group-hover:text-primary transition-colors">{item.title}</h4>
                          <p className="text-[9px] text-block font-bold text-surface-400 mt-1 max-w-full leading-normal line-clamp-2">{item.desc}</p>
                       </div>
                    </button>
                 ))}
              </div>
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

          <div className="space-y-6">
            {/* COMPREHENSIVE CATEGORY DISTRIBUTION CHART & ANALYSIS */}
            <section id="category-distribution-analysis" className="card-professional !p-5 md:!p-8 transition-shadow hover:shadow-md">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 border-b border-surface-200 pb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-primary/15 rounded-xl text-primary">
                    <PieIcon size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-surface-900 text-xl tracking-tight">Category Distribution</h3>
                    <p className="text-[10px] font-bold text-surface-500 uppercase tracking-wider">Visual breakdown of expense weights and transactional frequencies</p>
                  </div>
                </div>
                <div className="flex flex-col md:items-end font-mono">
                  <span className="text-[9px] font-bold text-surface-400 uppercase tracking-wider leading-none">Total Classified Outflows</span>
                  <span className="text-xl font-black text-danger mt-1">-{formatCurrency(totalExpenses, settings.currency)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {/* Visual Pie-Chart Canvas */}
                <div className="md:col-span-5 h-[230px] relative flex items-center justify-center min-w-0">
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
                    <span className="text-[9px] text-surface-400 font-bold uppercase tracking-wider">Spent</span>
                    <span className="text-xl md:text-2xl font-black text-surface-900 leading-none mt-0.5">
                      -{formatCurrency(totalExpenses, settings.currency).split('.')[0]}
                    </span>
                    <span className="text-[8px] text-surface-400 font-bold mt-1 text-center bg-surface-200 px-2 py-0.5 rounded-md uppercase">
                      {categorySpending.length} Categories
                    </span>
                  </div>
                </div>

                {/* Progress-Bar List with Weight Ratios & Frequency Indices */}
                <div className="md:col-span-7 space-y-4">
                  {categorySpending.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center text-surface-400 border border-dashed border-surface-250 rounded-2xl bg-surface-50">
                      <PieIcon size={28} className="stroke-1 mb-2 text-surface-300" />
                      <p className="text-[10px] font-bold uppercase tracking-widest">No evaluation logs found</p>
                      <p className="text-xs text-surface-500 mt-1 max-w-[200px]">Add expense transactions to generate your dynamic categoric distribution analysis.</p>
                    </div>
                  ) : (
                    <div className="space-y-3.5 max-h-[240px] overflow-y-auto pr-2 scrollbar-none">
                      {categorySpending.map((entry: any, index: number) => {
                        const pct = totalExpenses > 0 ? (entry.value / totalExpenses) * 105 : 0; // Normalized weight ratio
                        const percentage = totalExpenses > 0 ? (entry.value / totalExpenses) * 100 : 0;
                        return (
                          <div key={entry.name} className="space-y-1.5 group/item">
                            <div className="flex items-center justify-between text-xs font-semibold text-surface-850">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0 transition-transform group-hover/item:scale-125" style={{ backgroundColor: entry.color }} />
                                <span className="truncate font-bold text-surface-900 text-[13px]">{entry.name}</span>
                                <span className="text-[9px] font-bold font-mono text-surface-400 bg-surface-200 px-1.5 py-0.5 rounded-md uppercase">
                                  {entry.count} {entry.count === 1 ? 'record' : 'records'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                                <span className="text-surface-900 font-black">{formatCurrency(entry.value, settings.currency)}</span>
                                <span className="text-surface-450 font-bold text-[9.5px]">({percentage.toFixed(0)}%)</span>
                              </div>
                            </div>
                            <div className="w-full bg-surface-200 h-2 rounded-full overflow-hidden relative">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(percentage, 100)}%` }}
                                transition={{ duration: 0.65, delay: index * 0.04 }}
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

            {/* EXPANDED EFFICIENCY / SURPLUS INDEX */}
            <section id="efficiency-tracker" className="card-professional !p-5 md:!p-8 flex flex-col justify-between transition-shadow hover:shadow-md">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-surface-900 text-lg tracking-tight">Efficiency & Surplus Index</h4>
                  <p className="text-[9px] font-bold text-surface-500 uppercase tracking-wider">Relative metrics measuring actual savings output</p>
                </div>
                <div className="bg-primary/10 text-primary px-3 py-1 rounded-xl text-[10px] font-bold font-mono">
                  LTM Balance
                </div>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-end mb-2.5">
                    <span className="text-[9.5px] font-bold text-surface-500 uppercase tracking-widest font-mono">Month-over-month Savings Rate</span>
                    <span className="text-xl font-black text-surface-900 tabular-nums">
                      {savingsRate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-surface-200 h-3 rounded-full overflow-hidden pr-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(0, Math.min(savingsRate, 100))}%` }}
                      className="bg-primary h-full rounded-full"
                    />
                  </div>
                </div>
                <div className="p-4 bg-surface-150 rounded-2xl border border-surface-250 flex items-start gap-3">
                  <span className="text-lg select-none">💡</span>
                  <p className="text-[11.5px] text-surface-700 font-bold leading-relaxed italic">
                    "{savingsRate >= 20 
                      ? "Excellent performance. Your monthly savings rate beats the target. Consider routing surplus assets directly into goals to earn compounding value." 
                      : "Optimization recommended: Your surplus is lower than recommended parameters. Review recurring liabilities and category weights to unlock cash flow."}"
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
