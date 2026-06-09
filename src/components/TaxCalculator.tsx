import React, { useState, useMemo } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, getCurrencySymbol } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calculator, 
  Info, 
  Receipt, 
  TrendingDown, 
  TrendingUp, 
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Search,
  X,
  Plus,
  ArrowUpRight,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Calendar,
  Trash2,
  Clock
} from 'lucide-react';

import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend,
  ReferenceArea
} from 'recharts';

enum TaxPayerCategory {
  MALE = 'Male',
  FEMALE_SENIOR = 'Female/Senior',
  DISABLED = 'Disabled',
  FREEDOM_FIGHTER = 'Freedom Fighter'
}

interface InvestmentState {
  savingsCertificate: string;
  lifeInsurance: string;
  dps: string;
  shareMarket: string;
  rpf: string;
  others: string;
}

const CATEGORY_LIMITS = {
  [TaxPayerCategory.MALE]: 350000,
  [TaxPayerCategory.FEMALE_SENIOR]: 400000,
  [TaxPayerCategory.DISABLED]: 475000,
  [TaxPayerCategory.FREEDOM_FIGHTER]: 500000,
};

const NEXT_SLABS = [
  { limit: 100000, rate: 5 },
  { limit: 400000, rate: 10 },
  { limit: 500000, rate: 15 },
  { limit: 500000, rate: 20 },
  { limit: 2000000, rate: 25 },
  { limit: Infinity, rate: 30 },
];

export function TaxCalculator() {
  const { settings, taxReminders, addTaxReminder, updateTaxReminder, deleteTaxReminder } = useApp();
  const [isMounted, setIsMounted] = useState(false);
  
  React.useEffect(() => {
    setIsMounted(true);
  }, []);
  
  // Basic State
  const [category, setCategory] = useState<TaxPayerCategory>(TaxPayerCategory.MALE);
  const [grossSalary, setGrossSalary] = useState<string>('');
  const [sourceTax, setSourceTax] = useState<string>('');
  
  // Investment State
  const [isInvestmentModalOpen, setIsInvestmentModalOpen] = useState(false);
  const [investments, setInvestments] = useState<InvestmentState>({
    savingsCertificate: '',
    lifeInsurance: '',
    dps: '',
    shareMarket: '',
    rpf: '',
    others: ''
  });

  // Reminder State
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [newReminder, setNewReminder] = useState({ title: '', dueDate: '', amount: '' });

  const upcomingReminders = useMemo(() => {
     if (!taxReminders) return [];
     const now = new Date();
     const sevenDaysFromNow = new Date();
     sevenDaysFromNow.setDate(now.getDate() + 7);
     
     return taxReminders.filter(r => {
        if (r.isPaid) return false;
        const due = new Date(r.dueDate);
        return due >= now && due <= sevenDaysFromNow;
     });
  }, [taxReminders]);

  // Derived Calculations
  const calculations = useMemo(() => {
    const salary = parseFloat(grossSalary) || 0;
    const sTax = parseFloat(sourceTax) || 0;
    
    // Actual Investment Calculation (Applying caps: 5L for Savings Cert, 1.2L for DPS)
    const scVal = Math.min(parseFloat(investments.savingsCertificate) || 0, 500000);
    const dpsVal = Math.min(parseFloat(investments.dps) || 0, 120000);
    const actualInvestment = scVal + dpsVal + (parseFloat(investments.lifeInsurance) || 0) + 
                             (parseFloat(investments.shareMarket) || 0) + (parseFloat(investments.rpf) || 0) + 
                             (parseFloat(investments.others) || 0);

    // 1. Exempted Income: Min(1/3 of Salary, 4,50,000)
    const exemptedIncome = Math.min(salary / 3, 450000);
    
    // 2. Total Taxable Income
    const taxableIncome = Math.max(0, salary - exemptedIncome);
    
    // 3. Allowable Investment: Min(15% of Taxable Income, 10,00,000)
    const allowableInvestment = Math.min(taxableIncome * 0.15, 1000000);
    
    // 4. Total Tax Payable (Slab-based)
    let tempTaxable = taxableIncome;
    let totalTaxPayable = 0;
    const slabBreakdown: { label: string; tax: number; amount: number; rate: number; limit: number }[] = [];

    // First Slab (0%)
    const firstLimit = CATEGORY_LIMITS[category];
    const amountInFirst = Math.min(tempTaxable, firstLimit);
    slabBreakdown.push({ label: 'Basic Exemption', tax: 0, amount: amountInFirst, rate: 0, limit: firstLimit });
    tempTaxable -= amountInFirst;

    // Remaining Slabs
    for (const slab of NEXT_SLABS) {
      const amountInSlab = Math.max(0, Math.min(tempTaxable, slab.limit));
      const taxInSlab = (amountInSlab * slab.rate) / 100;
      totalTaxPayable += taxInSlab;
      slabBreakdown.push({ 
        label: slab.limit === Infinity ? 'Higher Income' : `Next ${slab.limit.toLocaleString()}`, 
        tax: taxInSlab, 
        amount: amountInSlab, 
        rate: slab.rate,
        limit: slab.limit
      });
      tempTaxable -= amountInSlab;
      if (tempTaxable <= 0) break;
    }

    // 5. Tax Rebate: Min(3% of Taxable Income, 15% of Actual Investment, 10,00,000)
    const rebate = Math.min(
      taxableIncome * 0.03,
      actualInvestment * 0.15,
      1000000
    );

    // 6. Net Tax Payable
    let netTaxPayable = Math.max(0, totalTaxPayable - rebate);
    // Minimum tax condition (5,000 if tax > 0)
    if (netTaxPayable > 0 && netTaxPayable < 5000) {
      netTaxPayable = 5000;
    }

    // 7. Final Net Tax Payable With Return
    const finalTaxWithReturn = netTaxPayable - sTax;
    const monthlyTds = finalTaxWithReturn / 12;

    return {
      salary,
      exemptedIncome,
      taxableIncome,
      allowableInvestment,
      actualInvestment,
      totalTaxPayable,
      rebate,
      netTaxPayable,
      finalTaxWithReturn,
      monthlyTds,
      slabBreakdown
    };
  }, [grossSalary, sourceTax, category, investments]);

  return (
    <div id="tax-calculator-view" className="space-y-4 md:space-y-6 pb-12 max-w-7xl mx-auto font-sans">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-surface-200 pb-6">
        <div className="space-y-3">

          <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-surface-900 tracking-tighter">Automated Tax Intelligence</h2>
          <p className="text-sm font-medium text-surface-500 max-w-xl">
            Precision-engineered tax calculation engine for Bangladeshi taxpayers. 
            Automated slab processing, investment rebate optimization, and return forecasting.
          </p>

          {upcomingReminders.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="inline-flex items-center gap-3 px-5 py-3 bg-danger/5 border border-danger/20 rounded-2xl text-danger"
            >
              <Bell size={18} className="animate-bounce" />
              <div className="space-y-0.5">
                <p className="text-[10px] font-black uppercase tracking-widest">Urgent: {upcomingReminders.length} Upcoming Deadline(s)</p>
                <p className="text-xs font-bold">{upcomingReminders[0].title} is due on {new Date(upcomingReminders[0].dueDate).toLocaleDateString()}</p>
              </div>
            </motion.div>
          )}
        </div>
        <div className="flex items-center gap-4">

           <button className="btn-secondary">
             <FileText size={18} />
             Generate PDF
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Core Inputs */}
        <div className="lg:col-span-5 space-y-10">
          {/* Category Selector */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-surface-500 uppercase tracking-[0.2em] px-1">Tax Payer Classification</label>
            <div className="grid grid-cols-2 gap-3">
              {Object.values(TaxPayerCategory).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "px-4 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 text-center",
                    category === cat 
                      ? "bg-primary border-primary text-white shadow-lg shadow-primary/20" 
                      : "bg-white border-surface-200 text-surface-500 hover:border-primary/50 hover:text-primary"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Salary & Source Tax */}
          <div className="space-y-6">
            <div className="space-y-4">
              <label className="text-[10px] font-black text-surface-500 uppercase tracking-[0.2em] px-1">Annual Gross Salary</label>
              <div className="relative group">
                <div className={cn(
                  "absolute inset-y-0 left-5 flex items-center text-surface-400 group-focus-within:text-primary transition-all duration-300 pointer-events-none",
                  grossSalary ? "opacity-0 translate-x-2" : "opacity-100"
                )}>
                  <span className="font-black text-lg">{getCurrencySymbol(settings.currency)}</span>
                </div>
                <input 
                  type="number"
                  value={grossSalary}
                  onChange={(e) => setGrossSalary(e.target.value)}
                  placeholder="e.g. 1,200,000"
                  className="w-full pl-14 pr-6 py-5 bg-white border-2 border-surface-200 rounded-3xl text-2xl font-black text-surface-900 focus:border-primary focus:ring-0 transition-all placeholder:text-surface-200"
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-black text-surface-500 uppercase tracking-[0.2em] px-1">Source Tax Paid (TDS/AIT)</label>
              <div className="relative group">
                <div className={cn(
                  "absolute inset-y-0 left-5 flex items-center text-surface-400 group-focus-within:text-primary transition-all duration-300 pointer-events-none",
                  sourceTax ? "opacity-0 translate-x-2" : "opacity-100"
                )}>
                  <span className="font-black text-lg">{getCurrencySymbol(settings.currency)}</span>
                </div>
                <input 
                  type="number"
                  value={sourceTax}
                  onChange={(e) => setSourceTax(e.target.value)}
                  placeholder="e.g. 50,000"
                  className="w-full pl-14 pr-6 py-5 bg-white border-2 border-surface-200 rounded-3xl text-2xl font-black text-surface-900 focus:border-primary focus:ring-0 transition-all placeholder:text-surface-200"
                />
              </div>
            </div>
          </div>

          {/* Investment Detail Trigger */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-surface-500 uppercase tracking-[0.2em] px-1">Actual Investment Portfolio</label>
            <button 
              onClick={() => setIsInvestmentModalOpen(true)}
              className="w-full card-professional p-6 flex items-center justify-between group hover:border-primary transition-all active:scale-[0.98] bg-surface-50/50"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                  <Calculator size={24} strokeWidth={2.5} />
                </div>
                <div>
                   <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Current Portfolio</p>
                   <p className="text-xl font-black text-surface-900 tabular-nums">
                     {formatCurrency(calculations.actualInvestment, settings.currency)}
                   </p>
                </div>
              </div>
              <Plus size={24} className="text-surface-300 group-hover:text-primary transition-colors" />
            </button>
          </div>

          {/* Reminder Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <label className="text-[10px] font-black text-surface-500 uppercase tracking-[0.2em]">Tax Payment Reminders</label>
              <button 
                onClick={() => setIsReminderModalOpen(true)}
                className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-1.5 hover:underline"
              >
                <Plus size={14} /> Add Reminder
              </button>
            </div>
            
            <div className="space-y-4">
              {taxReminders && taxReminders.length > 0 ? (
                taxReminders.map((reminder) => (
                  <motion.div 
                    key={reminder.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "p-5 rounded-3xl border-2 transition-all flex items-center justify-between group",
                      reminder.isPaid 
                        ? "bg-surface-50 border-surface-150 opacity-60" 
                        : "bg-surface-100 border-primary/10 hover:border-primary/30"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center transition-colors",
                        reminder.isPaid ? "bg-surface-200 text-surface-400" : "bg-primary/10 text-primary"
                      )}>
                        {reminder.isPaid ? <CheckCircle2 size={18} /> : <Clock size={18} />}
                      </div>
                      <div className="space-y-0.5">
                        <p className={cn("text-sm font-black text-surface-900", reminder.isPaid && "line-through")}>{reminder.title}</p>
                        <div className="flex items-center gap-3">
                          <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest flex items-center gap-1">
                            <Calendar size={12} /> {new Date(reminder.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                          {reminder.amount && (
                            <p className="text-[10px] font-black text-primary uppercase tracking-widest">
                              {formatCurrency(reminder.amount, settings.currency)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => updateTaxReminder(reminder.id, { isPaid: !reminder.isPaid })}
                        className="p-2 hover:bg-success/10 text-success rounded-xl transition-colors"
                        title={reminder.isPaid ? "Mark as unpaid" : "Mark as paid"}
                      >
                        <CheckCircle2 size={18} />
                      </button>
                      <button 
                        onClick={() => deleteTaxReminder(reminder.id)}
                        className="p-2 hover:bg-danger/10 text-danger rounded-xl transition-colors"
                        title="Delete reminder"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="p-10 bg-surface-50 rounded-3xl border-2 border-dashed border-surface-200 flex flex-col items-center justify-center text-center space-y-3">
                   <div className="w-12 h-12 bg-surface-100 rounded-full flex items-center justify-center text-surface-400">
                      <Bell size={24} />
                   </div>
                   <div className="space-y-1">
                      <p className="text-xs font-black text-surface-900 uppercase tracking-widest">No Active Reminders</p>
                      <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest max-w-[200px]">
                        Set alerts for upcoming tax filings or installments.
                      </p>
                   </div>
                </div>
              )}
            </div>
          </div>

          {/* Alert */}
          <div className="p-6 bg-warning/5 border border-warning/10 rounded-3xl flex gap-4 mt-6">
             <AlertTriangle className="text-warning shrink-0" size={20} />
             <p className="text-[10px] font-bold text-surface-600 leading-relaxed uppercase tracking-[0.1em]">
               Minimum tax of {getCurrencySymbol(settings.currency)} 5,000 applies to taxpayers residing in City Corporation areas if any tax is due.
             </p>
          </div>
        </div>

        {/* Detailed Results */}
        <div className="lg:col-span-7 space-y-8">
           {/* Primary Highlights */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-surface-900 text-white p-10 rounded-[48px] space-y-6 relative overflow-hidden shadow-2xl">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[60px] rounded-full" />
                 <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.25rem]">Liability With Return</p>
                 <div className="space-y-2">
                    <h4 className="text-6xl font-black tabular-nums tracking-tighter">
                      {formatCurrency(Math.max(0, calculations.finalTaxWithReturn), settings.currency)}
                    </h4>
                    {calculations.monthlyTds > 0 && (
                      <p className="text-xs font-bold text-white/30 flex items-center gap-2">
                        <TrendingUp size={14} className="text-danger" /> 
                        Avg. {formatCurrency(calculations.monthlyTds, settings.currency)} / month
                      </p>
                    )}
                 </div>
                 <div className={cn(
                    "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border",
                    calculations.finalTaxWithReturn <= 0 ? "bg-success/10 border-success/20 text-success" : "bg-danger/10 border-danger/20 text-danger"
                 )}>
                   {calculations.finalTaxWithReturn <= 0 ? (
                     <>Cleared Account <CheckCircle2 size={12} /></>
                   ) : (
                     <>Pending Settlement <ArrowUpRight size={12} /></>
                   )}
                 </div>
              </div>

              <div className="bg-primary text-white p-10 rounded-[48px] space-y-6 relative overflow-hidden shadow-2xl shadow-primary/30">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 blur-[60px] rounded-full" />
                 <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.25rem]">Optimized Rebate</p>
                 <div className="space-y-2">
                    <h4 className="text-6xl font-black tabular-nums tracking-tighter">
                      {formatCurrency(calculations.rebate, settings.currency)}
                    </h4>
                    <p className="text-xs font-bold text-white/40">
                      Saved from {formatCurrency(calculations.actualInvestment, settings.currency)} investment
                    </p>
                 </div>
                 <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/10">
                   System Optimized <ShieldCheck size={12} />
                 </div>
              </div>
           </div>

           {/* Core Metrics */}
           <div className="card-professional p-10 space-y-10">
              <h4 className="text-2xl font-black text-surface-900 tracking-tight flex items-center gap-4">
                <Search size={28} className="text-primary" />
                Calculation Audit
              </h4>
              
              <div className="grid grid-cols-1 gap-8">
                <ResultRow 
                  label="Exempted Income" 
                  value={formatCurrency(calculations.exemptedIncome, settings.currency)}
                  description="Automatic 1/3 or 4.5L Cap"
                />
                <ResultRow 
                  label="Total Taxable Income" 
                  value={formatCurrency(calculations.taxableIncome, settings.currency)}
                  description="Annual Salary - Total Exemptions"
                />
                <ResultRow 
                  label="Allowable Investment" 
                  value={formatCurrency(calculations.allowableInvestment, settings.currency)}
                  description="Max threshold for rebate generation"
                  highlight
                />
                <ResultRow 
                  label="Net Tax Liability" 
                  value={formatCurrency(calculations.netTaxPayable, settings.currency)}
                  description="After slabs & rebate applied"
                />
              </div>
           </div>

           {/* Slabs Analysis */}
           <div className="card-professional p-10 space-y-12">
              <div className="flex items-center justify-between">
                 <div className="space-y-1">
                   <h4 className="text-2xl font-black text-surface-900 tracking-tight">Income Bracket Analytics</h4>
                   <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">NBR Rule 2024-B • {category}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-xl font-black text-primary">{formatCurrency(calculations.totalTaxPayable, settings.currency)}</p>
                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Gross Liability</p>
                 </div>
              </div>

              {/* Total Utilization Overview */}
              <div className="space-y-4">
                 <p className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Global Income Distribution</p>
                 <div className="h-20 bg-surface-50 rounded-[40px] p-3 flex gap-2 border-2 border-surface-100 shadow-inner overflow-hidden">
                   {calculations.slabBreakdown.map((slab, i) => {
                     const width = (slab.amount / (calculations.taxableIncome || 1)) * 100;
                     if (width === 0) return null;
                     return (
                       <motion.div
                         key={i}
                         initial={{ width: 0, opacity: 0 }}
                         animate={{ width: `${width}%`, opacity: 1 }}
                         transition={{ delay: i * 0.1, duration: 1, ease: [0.16, 1, 0.3, 1] }}
                         className={cn(
                           "h-full rounded-3xl flex flex-col items-center justify-center transition-all hover:scale-[1.02] hover:z-10 cursor-help relative group",
                           slab.rate === 0 ? "bg-surface-200" : 
                           slab.rate === 5 ? "bg-success/80" : 
                           slab.rate === 10 ? "bg-primary/60" :
                           slab.rate === 15 ? "bg-primary/75" :
                           slab.rate === 20 ? "bg-primary/90" :
                           "bg-surface-900"
                         )}
                       >
                         {width > 8 && (
                           <div className="flex flex-col items-center">
                             <span className={cn(
                               "text-[10px] font-black tabular-nums",
                               slab.rate === 0 ? "text-surface-500" : "text-white"
                             )}>{slab.rate}%</span>
                           </div>
                         )}
                         <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 px-4 py-3 bg-surface-900 text-white rounded-2xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap z-50 shadow-2xl border border-white/10">
                            <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">{slab.label}</p>
                            <p className="text-sm font-black">{formatCurrency(slab.amount, settings.currency)}</p>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-[12px] border-transparent border-t-surface-900" />
                         </div>
                       </motion.div>
                     );
                   })}
                 </div>
              </div>
              
              {/* Detailed Bracket Utilization Chart */}
              <div className="space-y-6">
                <p className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Per-Bracket Utilization Impact</p>
                <div className="h-[400px] w-full min-w-0">
                  {isMounted && (
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                      <BarChart
                        layout="vertical"
                        data={calculations.slabBreakdown.map(s => ({
                          name: s.label,
                          utilized: s.amount,
                          remaining: s.limit === Infinity ? 0 : Math.max(0, s.limit - s.amount),
                          rate: s.rate,
                          tax: s.tax
                        }))}
                        margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                        barSize={32}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          fontSize={10} 
                          fontWeight={900}
                          axisLine={false}
                          tickLine={false}
                          width={120}
                          tick={{ fill: '#64748B', fontFamily: 'Inter' }}
                        />
                        <Tooltip 
                          cursor={{ fill: 'transparent' }} 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-surface-900 p-4 rounded-2xl shadow-2xl border border-white/10 text-white space-y-2">
                                  <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">{data.name}</p>
                                  <div className="flex justify-between gap-8">
                                    <span className="text-xs font-bold text-white/60 text-[10px] uppercase">Utilized</span>
                                    <span className="text-sm font-black">{formatCurrency(data.utilized, settings.currency)}</span>
                                  </div>
                                  <div className="flex justify-between gap-8">
                                    <span className="text-xs font-bold text-white/60 text-[10px] uppercase">Bracket Tax</span>
                                    <span className="text-sm font-black text-white">{formatCurrency(data.tax, settings.currency)}</span>
                                  </div>
                                  <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                                     <span className="text-[9px] font-black bg-white/10 px-2 py-0.5 rounded uppercase tracking-widest">{data.rate}% Rate</span>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="utilized" stackId="a" radius={[0, 0, 0, 0]}>
                          {calculations.slabBreakdown.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={
                                entry.rate === 0 ? "#94A3B8" : 
                                entry.rate === 5 ? "#10B981" : 
                                "#0F172A"
                              } 
                            />
                          ))}
                        </Bar>
                        <Bar dataKey="remaining" stackId="a" fill="#F1F5F9" radius={[0, 16, 16, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Legend Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-surface-100">
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Active Brackets</p>
                   <p className="text-xl font-black text-surface-900">{calculations.slabBreakdown.filter(s => s.amount > 0).length}</p>
                </div>
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Top Marginal Rate</p>
                   <p className="text-xl font-black text-surface-900">{Math.max(...calculations.slabBreakdown.filter(s => s.amount > 0).map(s => s.rate))}%</p>
                </div>
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Exemption Impact</p>
                   <p className="text-xl font-black text-success">{formatCurrency(CATEGORY_LIMITS[category], settings.currency)}</p>
                </div>
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Avg Tax Rate</p>
                   <p className="text-xl font-black text-surface-900">
                     {calculations.taxableIncome > 0 ? ((calculations.totalTaxPayable / calculations.taxableIncome) * 100).toFixed(1) : '0'}%
                   </p>
                </div>
              </div>
           </div>
        </div>
      </div>

      {/* Investment Modal */}
      <AnimatePresence>
        {isInvestmentModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
             <motion.div
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setIsInvestmentModalOpen(false)}
               className="absolute inset-0 bg-surface-900/60 backdrop-blur-xl"
             />
             <motion.div
               initial={{ opacity: 0, scale: 0.9, y: 30 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 30 }}
               className="relative bg-surface-100 w-full max-w-2xl rounded-[48px] shadow-2xl border border-surface-300 overflow-hidden"
             >
                <div className="p-12 space-y-10 max-h-[90vh] overflow-y-auto">
                   <div className="flex items-center justify-between">
                      <div className="space-y-1">
                         <h3 className="text-4xl font-black text-surface-900 tracking-tighter">Investment Details</h3>
                         <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em]">Update profile for rebate optimization</p>
                      </div>
                      <button onClick={() => setIsInvestmentModalOpen(false)} className="p-4 bg-surface-50 rounded-full hover:bg-danger/10 hover:text-danger transition-all active:scale-90">
                        <X size={28} />
                      </button>
                   </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
                      <InvestmentInput 
                        label="Savings Certificate" 
                        value={investments.savingsCertificate}
                        onChange={(v) => setInvestments(prev => ({ ...prev, savingsCertificate: v }))}
                        cap="Cap enforced: 5,00,000"
                        max={500000}
                      />
                      <InvestmentInput 
                        label="Life Insurance Premium" 
                        value={investments.lifeInsurance}
                        onChange={(v) => setInvestments(prev => ({ ...prev, lifeInsurance: v }))}
                        max={200000}
                      />
                      <InvestmentInput 
                        label="Deposit Pension (DPS)" 
                        value={investments.dps}
                        onChange={(v) => setInvestments(prev => ({ ...prev, dps: v }))}
                        cap="Cap enforced: 1,20,000"
                        max={120000}
                      />
                      <InvestmentInput 
                        label="Share Market (Stock/Mutual)" 
                        value={investments.shareMarket}
                        onChange={(v) => setInvestments(prev => ({ ...prev, shareMarket: v }))}
                        max={1000000}
                      />
                      <InvestmentInput 
                        label="PF Contribution (Employer/Self)" 
                        value={investments.rpf}
                        onChange={(v) => setInvestments(prev => ({ ...prev, rpf: v }))}
                        max={500000}
                      />
                      <InvestmentInput 
                        label="Other Qualified Assets" 
                        value={investments.others}
                        onChange={(v) => setInvestments(prev => ({ ...prev, others: v }))}
                        max={300000}
                      />
                    </div>

                   <div className="flex flex-col gap-6">
                      <div className="p-10 bg-surface-900 border border-surface-800 rounded-[40px] space-y-6 relative overflow-hidden text-white">
                         <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-3xl rounded-full" />
                         <div className="flex justify-between items-end">
                            <div className="space-y-1">
                               <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Total Portfolio Assessment</p>
                               <p className="text-5xl font-black tabular-nums tracking-tighter">
                                 {formatCurrency(calculations.actualInvestment, settings.currency)}
                               </p>
                            </div>
                            <div className="text-right space-y-1">
                               <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Allowable Threshold</p>
                               <p className="text-xl font-black text-primary-light tabular-nums">
                                 {formatCurrency(calculations.allowableInvestment, settings.currency)}
                               </p>
                            </div>
                         </div>
                         
                         <div className="space-y-3">
                            <div className="h-4 bg-white/5 rounded-full overflow-hidden border border-white/10 p-1">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 animate={{ width: `${Math.min(100, (calculations.actualInvestment / calculations.allowableInvestment) * 100)}%` }}
                                 className={cn(
                                   "h-full rounded-full transition-all duration-1000 shadow-lg",
                                   calculations.actualInvestment >= calculations.allowableInvestment ? "bg-success shadow-success/20" : "bg-primary shadow-primary/20"
                                 )}
                               />
                            </div>
                            <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest px-1">
                               <span className={cn(calculations.actualInvestment >= calculations.allowableInvestment ? "text-success" : "text-white/40")}>
                                 {calculations.actualInvestment >= calculations.allowableInvestment ? "Optimization Limit Reached" : `${((calculations.actualInvestment / calculations.allowableInvestment) * 100).toFixed(1)}% Benchmark Utilization`}
                               </span>
                               {calculations.actualInvestment < calculations.allowableInvestment && (
                                 <span className="text-primary-light">Capacity: {formatCurrency(calculations.allowableInvestment - calculations.actualInvestment, settings.currency)}</span>
                               )}
                            </div>
                         </div>
                      </div>
                   </div>

                   <button 
                     onClick={() => setIsInvestmentModalOpen(false)}
                     className="w-full btn-primary py-6 text-sm font-black tracking-[0.3em] shadow-xl shadow-primary/20"
                   >
                     PROPAGATE CHANGES
                   </button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-tax-reminder-trigger"
        onClick={() => setIsReminderModalOpen(true)}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110 animate-fade-in"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Create Tax Reminder"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* Reminder Modal */}
      <AnimatePresence>
        {isReminderModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
             <motion.div
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setIsReminderModalOpen(false)}
               className="absolute inset-0 bg-surface-900/60 backdrop-blur-xl"
             />
             <motion.div
               initial={{ opacity: 0, scale: 0.9, y: 30 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 30 }}
               className="relative bg-surface-100 w-full max-w-lg rounded-[48px] shadow-2xl border border-surface-300 overflow-hidden"
             >
                <div className="p-12 space-y-8">
                   <div className="flex items-center justify-between">
                      <div className="space-y-1">
                         <h3 className="text-3xl font-black text-surface-900 tracking-tighter">New Reminder</h3>
                         <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em]">Set critical date notification</p>
                      </div>
                      <button onClick={() => setIsReminderModalOpen(false)} className="p-4 bg-surface-50 rounded-full hover:bg-danger/10 hover:text-danger transition-all active:scale-90">
                        <X size={24} />
                      </button>
                   </div>

                   <div className="space-y-6">
                      <div className="space-y-3">
                         <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Reminder Title</label>
                         <input 
                           type="text"
                           value={newReminder.title}
                           onChange={(e) => setNewReminder(prev => ({ ...prev, title: e.target.value }))}
                           placeholder="e.g. Return Filing Due Date"
                           className="w-full px-6 py-4 bg-surface-50 border-2 border-surface-200 rounded-2xl text-base font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all placeholder:text-surface-300"
                         />
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                           <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Due Date</label>
                           <input 
                             type="date"
                             value={newReminder.dueDate}
                             onChange={(e) => setNewReminder(prev => ({ ...prev, dueDate: e.target.value }))}
                             className="w-full px-6 py-4 bg-surface-50 border-2 border-surface-200 rounded-2xl text-base font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all"
                           />
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Estimated Amount</label>
                           <div className="relative group">
                              <div className="absolute inset-y-0 left-4 flex items-center text-surface-400">
                                <span className="font-black text-sm">{getCurrencySymbol(settings.currency)}</span>
                              </div>
                              <input 
                                type="number"
                                value={newReminder.amount}
                                onChange={(e) => setNewReminder(prev => ({ ...prev, amount: e.target.value }))}
                                placeholder="0"
                                className="w-full pl-10 pr-6 py-4 bg-surface-50 border-2 border-surface-200 rounded-2xl text-base font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all placeholder:text-surface-300"
                              />
                           </div>
                        </div>
                      </div>
                   </div>

                   <button 
                     onClick={() => {
                       if (!newReminder.title || !newReminder.dueDate) return;
                       addTaxReminder({
                         title: newReminder.title,
                         dueDate: newReminder.dueDate,
                         amount: parseFloat(newReminder.amount) || undefined,
                         isPaid: false
                       });
                       setNewReminder({ title: '', dueDate: '', amount: '' });
                       setIsReminderModalOpen(false);
                     }}
                     disabled={!newReminder.title || !newReminder.dueDate}
                     className="w-full btn-primary py-5 text-xs font-black tracking-[0.3em] shadow-xl shadow-primary/20 disabled:opacity-50 disabled:grayscale"
                   >
                     ACTIVATE REMINDER
                   </button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResultRow({ label, value, description, highlight }: { label: string; value: string; description?: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center group/row py-2">
       <div className="space-y-1">
          <p className="text-sm font-black text-surface-900 group-hover/row:text-primary transition-colors tracking-tight">{label}</p>
          {description && <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">{description}</p>}
       </div>
       <p className={cn(
         "text-2xl font-black tabular-nums tracking-tighter",
         highlight ? "text-primary scale-110 origin-right transition-transform" : "text-surface-900"
       )}>
         {value}
       </p>
    </div>
  );
}

function InvestmentInput({ label, value, onChange, cap, max }: { label: string; value: string; onChange: (v: string) => void; cap?: string; max?: number }) {
  const { settings } = useApp();
  const numericValue = parseFloat(value) || 0;
  const sliderMax = max || 1000000;
  
  return (
    <div className="space-y-4 p-6 bg-surface-50/50 rounded-[32px] border border-surface-100 group hover:border-primary/30 transition-all">
       <div className="flex justify-between items-baseline px-1">
          <div className="space-y-0.5">
            <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest">{label}</label>
            {cap && <p className="text-[9px] font-bold text-danger uppercase tracking-tight">{cap}</p>}
          </div>
          <span className="text-xl font-black text-surface-900 tabular-nums">
            {formatCurrency(numericValue, settings.currency)}
          </span>
       </div>
       
       <div className="space-y-4">
         <div className="relative h-2 bg-surface-200 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (numericValue / sliderMax) * 100)}%` }}
              className={cn(
                "h-full rounded-full transition-all duration-300",
                numericValue >= sliderMax && max ? "bg-danger" : "bg-primary"
              )}
            />
            <input 
              type="range"
              min="0"
              max={sliderMax}
              step="1000"
              value={numericValue}
              onChange={(e) => onChange(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
         </div>
         
         <div className="relative group/input">
            <div className={cn(
              "absolute inset-y-0 left-5 flex items-center text-surface-400 group-focus-within/input:text-primary transition-all duration-300 pointer-events-none",
              value ? "opacity-0 translate-x-2" : "opacity-100"
            )}>
              <span className="font-black text-xs">{getCurrencySymbol(settings.currency)}</span>
            </div>
            <input 
              type="number"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Enter amount manual..."
              className="w-full pl-5 pr-6 py-3 bg-white border-2 border-surface-100 rounded-2xl text-sm font-bold text-surface-900 focus:border-primary focus:ring-0 transition-all placeholder:text-surface-200"
            />
         </div>
       </div>
    </div>
  );
}
