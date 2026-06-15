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
    <div id="tax-calculator-view" className="space-y-3 pb-8 max-w-7xl mx-auto font-sans">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-surface-200 pb-3">
        <div className="space-y-1">

          <h2 className="text-xl sm:text-2xl font-black text-surface-900 tracking-tight">Automated Tax Calculation</h2>
          <p className="text-xs font-semibold text-surface-500 max-w-xl leading-relaxed">
            Automated tax planning and modeling engine mapped to local tax slabs, optimized investment rebates, and real-time calculation auditing.
          </p>

          {upcomingReminders.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-danger/5 border border-danger/20 rounded-xl text-danger mt-1"
            >
              <Bell size={14} className="animate-bounce" />
              <div className="space-y-0.5">
                <p className="text-[8px] font-black uppercase tracking-widest">Urgent: {upcomingReminders.length} Upcoming Deadline(s)</p>
                <p className="text-[10px] font-bold">{upcomingReminders[0].title} is due on {new Date(upcomingReminders[0].dueDate).toLocaleDateString()}</p>
              </div>
            </motion.div>
          )}
        </div>
        <div className="flex items-center gap-2 mt-2 md:mt-0">

           <button className="btn-secondary py-1.5 px-3 rounded-lg text-xs">
             <FileText size={14} />
             Generate PDF
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Core Inputs */}
        <div className="lg:col-span-5 space-y-4">
          {/* Category Selector */}
          <div className="space-y-2">
            <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Tax Payer Classification</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(TaxPayerCategory).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border text-center cursor-pointer",
                    category === cat 
                      ? "bg-primary border-primary text-white shadow-sm" 
                      : "bg-white dark:bg-surface-200 border-surface-200 text-surface-500 hover:border-primary/50 hover:text-primary"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Salary & Source Tax Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[9px] font-black text-surface-500 uppercase tracking-[0.15em] px-0.5">Annual Gross Salary</label>
              <div className="relative group">
                <div className={cn(
                  "absolute inset-y-0 left-3.5 flex items-center text-surface-400 group-focus-within:text-primary transition-all duration-300 pointer-events-none",
                  grossSalary ? "opacity-0 translate-x-1.5" : "opacity-100"
                )}>
                  <span className="font-bold text-sm">{getCurrencySymbol(settings.currency)}</span>
                </div>
                <input 
                  type="number"
                  value={grossSalary}
                  onChange={(e) => setGrossSalary(e.target.value)}
                  placeholder="e.g. 1,200,000"
                  className="w-full pl-8 pr-4 py-2 bg-white dark:bg-surface-200 border border-surface-300 rounded-xl text-base font-black text-surface-900 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none placeholder:text-surface-300"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-black text-surface-500 uppercase tracking-[0.15em] px-0.5">Source Tax Paid (TDS/AIT)</label>
              <div className="relative group">
                <div className={cn(
                  "absolute inset-y-0 left-3.5 flex items-center text-surface-400 group-focus-within:text-primary transition-all duration-300 pointer-events-none",
                  sourceTax ? "opacity-0 translate-x-1.5" : "opacity-100"
                )}>
                  <span className="font-bold text-sm">{getCurrencySymbol(settings.currency)}</span>
                </div>
                <input 
                  type="number"
                  value={sourceTax}
                  onChange={(e) => setSourceTax(e.target.value)}
                  placeholder="e.g. 50,000"
                  className="w-full pl-8 pr-4 py-2 bg-white dark:bg-surface-200 border border-surface-300 rounded-xl text-base font-black text-surface-900 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none placeholder:text-surface-300"
                />
              </div>
            </div>
          </div>

          {/* Investment Detail Trigger */}
          <div className="space-y-2">
            <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Actual Investment Portfolio</label>
            <button 
              onClick={() => setIsInvestmentModalOpen(true)}
              className="w-full card-professional p-3 flex flex-col gap-2.5 group hover:border-primary transition-all active:scale-[0.98] bg-surface-50/50 cursor-pointer text-left"
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                  <div className="w-8.5 h-8.5 bg-primary/10 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shrink-0">
                    <Calculator size={16} strokeWidth={2.5} />
                  </div>
                  <div>
                     <p className="text-[8px] font-black text-surface-400 uppercase tracking-widest">Current Portfolio</p>
                     <p className="text-base font-black text-surface-900 tabular-nums">
                       {formatCurrency(calculations.actualInvestment, settings.currency)}
                     </p>
                  </div>
                </div>
                <Plus size={16} className="text-surface-400 group-hover:text-primary transition-colors" />
              </div>

              {/* Informative miniature colorful pills of active allocations */}
              {(parseFloat(investments.savingsCertificate) > 0 || 
                parseFloat(investments.dps) > 0 || 
                parseFloat(investments.lifeInsurance) > 0 || 
                parseFloat(investments.shareMarket) > 0 || 
                parseFloat(investments.rpf) > 0 || 
                parseFloat(investments.others) > 0) ? (
                <div className="flex flex-wrap gap-1 pt-2 border-t border-surface-200/40 dark:border-surface-700/40 w-full">
                  {parseFloat(investments.savingsCertificate) > 0 && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/15">Cert: {formatCurrency(Math.min(parseFloat(investments.savingsCertificate) || 0, 500000), settings.currency)}</span>
                  )}
                  {parseFloat(investments.dps) > 0 && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/15">DPS: {formatCurrency(Math.min(parseFloat(investments.dps) || 0, 120000), settings.currency)}</span>
                  )}
                  {parseFloat(investments.lifeInsurance) > 0 && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/15">Life: {formatCurrency(parseFloat(investments.lifeInsurance) || 0, settings.currency)}</span>
                  )}
                  {parseFloat(investments.shareMarket) > 0 && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/15">Share: {formatCurrency(parseFloat(investments.shareMarket) || 0, settings.currency)}</span>
                  )}
                  {parseFloat(investments.rpf) > 0 && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/15">PF: {formatCurrency(parseFloat(investments.rpf) || 0, settings.currency)}</span>
                  )}
                  {parseFloat(investments.others) > 0 && (
                    <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-surface-400/10 text-surface-600 dark:text-surface-300 border border-surface-300/15">Other: {formatCurrency(parseFloat(investments.others) || 0, settings.currency)}</span>
                  )}
                </div>
              ) : (
                <div className="text-[8px] italic text-surface-400 font-bold px-0.5 pt-0.5">No investments declared. Click to optimize rebate.</div>
              )}
            </button>
          </div>

          {/* Reminder Section */}
          <div className="space-y-2">
            <div className="flex justify-between items-center px-0.5">
              <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest">Tax Reminders</label>
              <button 
                onClick={() => setIsReminderModalOpen(true)}
                className="text-[9px] font-black text-primary uppercase tracking-widest flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus size={12} /> Add
              </button>
            </div>
            
            <div className="space-y-2">
              {taxReminders && taxReminders.length > 0 ? (
                taxReminders.map((reminder) => (
                  <motion.div 
                    key={reminder.id}
                    layout
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "p-2.5 rounded-xl border transition-all flex items-center justify-between group",
                      reminder.isPaid 
                        ? "bg-surface-50 border-surface-300 dark:border-surface-700/50 opacity-60" 
                        : "bg-surface-100 border-primary/10 hover:border-primary/20"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0",
                        reminder.isPaid ? "bg-surface-200 text-surface-400" : "bg-primary/10 text-primary"
                      )}>
                        {reminder.isPaid ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                      </div>
                      <div className="space-y-0.5">
                        <p className={cn("text-xs font-black text-surface-900", reminder.isPaid && "line-through")}>{reminder.title}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest flex items-center gap-0.5">
                            <Calendar size={10} /> {new Date(reminder.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                          {reminder.amount && (
                            <p className="text-[9px] font-black text-primary uppercase tracking-widest">
                              {formatCurrency(reminder.amount, settings.currency)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button 
                        onClick={() => updateTaxReminder(reminder.id, { isPaid: !reminder.isPaid })}
                        className="p-1 hover:bg-success/10 text-success rounded-lg transition-colors cursor-pointer"
                        title={reminder.isPaid ? "Mark as unpaid" : "Mark as paid"}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                      <button 
                        onClick={() => deleteTaxReminder(reminder.id)}
                        className="p-1 hover:bg-danger/10 text-danger rounded-lg transition-colors cursor-pointer"
                        title="Delete reminder"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="p-5 bg-surface-50 rounded-xl border border-dashed border-surface-200 flex flex-col items-center justify-center text-center space-y-1.5">
                   <div className="w-8 h-8 bg-surface-100 rounded-full flex items-center justify-center text-surface-400">
                      <Bell size={16} />
                   </div>
                   <div className="space-y-0.5">
                      <p className="text-[9px] font-black text-surface-900 uppercase tracking-widest">No Active Reminders</p>
                      <p className="text-[8.5px] font-bold text-surface-400 uppercase tracking-widest max-w-[200px]">
                        Set alerts for upcoming tax filings or installments.
                      </p>
                   </div>
                </div>
              )}
            </div>
          </div>

          {/* Alert */}
          <div className="p-3 bg-warning/5 border border-warning/10 rounded-xl flex gap-2.5 mt-3">
             <AlertTriangle className="text-warning shrink-0" size={14} />
             <p className="text-[9px] font-bold text-surface-600 leading-relaxed uppercase tracking-wider">
               Minimum tax of {getCurrencySymbol(settings.currency)} 5,000 applies to taxpayers residing in City Corporation areas if any tax is due.
             </p>
          </div>
        </div>

        {/* Detailed Results */}
        <div className="lg:col-span-7 space-y-4">
           {/* Primary Highlights */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-surface-900 text-white p-5 rounded-2xl space-y-3 relative overflow-hidden shadow-lg border border-surface-800">
                 <div className="absolute top-0 right-0 w-24 h-24 bg-primary/20 blur-[50px] rounded-full" />
                 <p className="text-[9px] font-black text-white/45 uppercase tracking-[0.15rem]">Liability With Return</p>
                 <div className="space-y-1">
                    <h4 className="text-3xl font-black tabular-nums tracking-tight">
                      {formatCurrency(Math.max(0, calculations.finalTaxWithReturn), settings.currency)}
                    </h4>
                    {calculations.monthlyTds > 0 && (
                      <p className="text-[10px] font-bold text-white/30 flex items-center gap-1">
                        <TrendingUp size={12} className="text-danger" /> 
                        Avg. {formatCurrency(calculations.monthlyTds, settings.currency)} / mo
                      </p>
                    )}
                 </div>
                 <div className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border",
                    calculations.finalTaxWithReturn <= 0 ? "bg-success/10 border-success/25 text-success" : "bg-danger/10 border-danger/25 text-danger"
                 )}>
                   {calculations.finalTaxWithReturn <= 0 ? (
                     <>Cleared Account <CheckCircle2 size={10} /></>
                   ) : (
                     <>Pending Settlement <ArrowUpRight size={10} /></>
                   )}
                 </div>
              </div>

              <div className="bg-primary text-white p-5 rounded-2xl space-y-3 relative overflow-hidden shadow-lg shadow-primary/10">
                 <div className="absolute top-0 right-0 w-24 h-24 bg-white/20 blur-[50px] rounded-full" />
                 <p className="text-[9px] font-black text-white/55 uppercase tracking-[0.15rem]">Optimized Rebate</p>
                 <div className="space-y-1">
                    <h4 className="text-3xl font-black tabular-nums tracking-tight">
                      {formatCurrency(calculations.rebate, settings.currency)}
                    </h4>
                    <p className="text-[10px] font-bold text-white/40">
                      Saved from {formatCurrency(calculations.actualInvestment, settings.currency)} investment
                    </p>
                 </div>
                 <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-white/10 rounded-md text-[8px] font-black uppercase tracking-wider border border-white/10">
                   System Optimized <ShieldCheck size={10} />
                 </div>
              </div>
           </div>

            {/* Core Metrics Bento */}
            <div className="card-professional p-5 space-y-4">
               <h4 className="text-sm font-black text-surface-900 tracking-tight flex items-center gap-2">
                 <Search size={16} className="text-primary" />
                 Calculation Audit
               </h4>
               
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-0.5">
                 <ResultCard 
                   label="Exempted Income" 
                   value={formatCurrency(calculations.exemptedIncome, settings.currency)}
                   description="1/3 Salary or 4.5L Max"
                   icon={ShieldCheck}
                   colorSuite={{
                     bg: "bg-amber-500/[0.04] dark:bg-amber-500/[0.02]",
                     text: "text-amber-600 dark:text-amber-400",
                     iconBg: "bg-amber-500/10",
                     iconText: "text-amber-600 dark:text-amber-400",
                     border: "border-amber-500/15 dark:border-amber-500/5"
                   }}
                 />
                 <ResultCard 
                   label="Taxable Income" 
                   value={formatCurrency(calculations.taxableIncome, settings.currency)}
                   description="Salary minus Exemptions"
                   icon={TrendingDown}
                   colorSuite={{
                     bg: "bg-rose-500/[0.04] dark:bg-rose-500/[0.02]",
                     text: "text-rose-500 dark:text-rose-400",
                     iconBg: "bg-rose-500/10",
                     iconText: "text-rose-500 dark:text-rose-400",
                     border: "border-rose-500/15 dark:border-rose-500/5"
                   }}
                 />
                 <ResultCard 
                   label="Allowable Limit" 
                   value={formatCurrency(calculations.allowableInvestment, settings.currency)}
                   description="Threshold for Rebates"
                   icon={Sparkles}
                   colorSuite={{
                     bg: "bg-primary/[0.04] dark:bg-primary/[0.02]",
                     text: "text-primary dark:text-blue-400",
                     iconBg: "bg-primary/10",
                     iconText: "text-primary dark:text-blue-400",
                     border: "border-primary/15 dark:border-primary/5"
                   }}
                 />
                 <ResultCard 
                   label="Net Tax Payable" 
                   value={formatCurrency(calculations.netTaxPayable, settings.currency)}
                   description="After Slabs & Rebates"
                   icon={Receipt}
                   colorSuite={{
                     bg: "shadow-sm bg-success/[0.04] dark:bg-success/[0.02]",
                     text: "text-success dark:text-emerald-400",
                     iconBg: "bg-success/10",
                     iconText: "text-success dark:text-emerald-400",
                     border: "border-success/15 dark:border-success/5"
                   }}
                 />
               </div>
            </div>

           {/* Slabs Analysis */}
           <div className="card-professional p-5 space-y-5">
              <div className="flex items-center justify-between">
                 <div className="space-y-0.5">
                    <h4 className="text-sm font-black text-surface-900 tracking-tight">Income Bracket Analytics</h4>
                    <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest">NBR Rule 2024-B • {category}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-base font-black text-primary">{formatCurrency(calculations.totalTaxPayable, settings.currency)}</p>
                    <p className="text-[8px] font-black text-surface-400 uppercase tracking-widest">Gross Liability</p>
                 </div>
              </div>

              {/* Total Utilization Overview */}
              <div className="space-y-1.5">
                 <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Global Income Distribution</p>
                 <div className="h-9 bg-surface-50 rounded-xl p-1.5 flex gap-1 border border-surface-100 shadow-inner overflow-hidden">
                   {calculations.slabBreakdown.map((slab, i) => {
                     const width = (slab.amount / (calculations.taxableIncome || 1)) * 100;
                     if (width === 0) return null;
                     return (
                       <motion.div
                         key={i}
                         initial={{ width: 0, opacity: 0 }}
                         animate={{ width: `${width}%`, opacity: 1 }}
                         transition={{ delay: i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                         className={cn(
                           "h-full rounded-lg flex flex-col items-center justify-center transition-all hover:scale-[1.02] hover:z-10 cursor-help relative group",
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
                               "text-[8px] font-black tabular-nums",
                               slab.rate === 0 ? "text-surface-500" : "text-white"
                             )}>{slab.rate}%</span>
                           </div>
                         )}
                         <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-2.5 py-1.5 bg-surface-900 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap z-50 shadow-xl border border-white/10 text-[9px]">
                            <p className="text-[8px] font-black text-white/40 uppercase tracking-widest mb-0.5">{slab.label}</p>
                            <p className="font-black">{formatCurrency(slab.amount, settings.currency)}</p>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-surface-900" />
                         </div>
                       </motion.div>
                     );
                   })}
                 </div>
              </div>
              
              {/* Detailed Bracket Utilization Chart */}
              <div className="space-y-3">
                <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Per-Bracket Utilization Impact</p>
                <div className="h-[200px] w-full min-w-0">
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
                        margin={{ top: 5, right: 15, left: 15, bottom: 5 }}
                        barSize={14}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          fontSize={9} 
                          fontWeight={900}
                          axisLine={false}
                          tickLine={false}
                          width={100}
                          tick={{ fill: '#64748B', fontFamily: 'Inter' }}
                        />
                        <Tooltip 
                          cursor={{ fill: 'transparent' }} 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-surface-900 p-3 rounded-xl shadow-xl border border-white/10 text-white space-y-1 max-w-[200px]">
                                  <p className="text-[8px] font-black text-white/45 uppercase tracking-widest">{data.name}</p>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-[9px] font-bold text-white/60 uppercase">Utilized</span>
                                    <span className="text-xs font-black">{formatCurrency(data.utilized, settings.currency)}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-[9px] font-bold text-white/60 uppercase">Bracket Tax</span>
                                    <span className="text-xs font-black text-white">{formatCurrency(data.tax, settings.currency)}</span>
                                  </div>
                                  <div className="pt-1.5 border-t border-white/10 flex justify-between items-center">
                                     <span className="text-[8px] font-black bg-white/10 px-1.5 py-0.5 rounded uppercase tracking-widest">{data.rate}% Rate</span>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="utilized" stackId="a" radius={[0, 0, 0, 0]}>
                          {calculations.slabBreakdown.map((entry, index) => {
                            // Dynamic color matching of horizontal segments to vertical bars
                            const getSlabColor = (rate: number) => {
                              if (rate === 0) return "#64748B"; // slate
                              if (rate === 5) return "#10B981"; // emerald
                              if (rate === 10) return "#6366F1"; // indigo
                              if (rate === 15) return "#3B82F6"; // blue
                              if (rate === 20) return "#8B5CF6"; // purple
                              if (rate === 25) return "#D946EF"; // magenta
                              return "#EF4444"; // red
                            };
                            return (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={getSlabColor(entry.rate)} 
                              />
                            );
                          })}
                        </Bar>
                        <Bar dataKey="remaining" stackId="a" fill="#F1F5F9" radius={[0, 8, 8, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Legend Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-surface-300 dark:border-surface-700/50">
                <div className="space-y-0.5">
                   <p className="text-[8px] font-black text-surface-400 uppercase tracking-widest">Active Brackets</p>
                   <p className="text-base font-black text-surface-900">{calculations.slabBreakdown.filter(s => s.amount > 0).length}</p>
                </div>
                <div className="space-y-0.5">
                   <p className="text-[8px] font-black text-surface-400 uppercase tracking-widest">Top Marginal Rate</p>
                   <p className="text-base font-black text-surface-900">{Math.max(...calculations.slabBreakdown.filter(s => s.amount > 0).map(s => s.rate))}%</p>
                </div>
                <div className="space-y-0.5">
                   <p className="text-[8px] font-black text-surface-400 uppercase tracking-widest">Exemption Impact</p>
                   <p className="text-base font-black text-success">{formatCurrency(CATEGORY_LIMITS[category], settings.currency)}</p>
                </div>
                <div className="space-y-0.5">
                   <p className="text-[8px] font-black text-surface-400 uppercase tracking-widest">Avg Tax Rate</p>
                   <p className="text-base font-black text-surface-900">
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
               className="relative bg-surface-100 w-full max-w-xl rounded-xl shadow-2xl border border-surface-300 overflow-hidden"
             >
                <div className="p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto">
                   <div className="flex items-center justify-between">
                      <div className="space-y-1">
                         <h3 className="text-lg font-black text-surface-900 tracking-tight">Investment Details</h3>
                         <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest">Update profile for rebate optimization</p>
                      </div>
                      <button onClick={() => setIsInvestmentModalOpen(false)} className="p-2 bg-surface-50 rounded-full hover:bg-danger/10 hover:text-danger hover:scale-105 transition-all cursor-pointer">
                        <X size={18} />
                      </button>
                   </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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

                   <div className="space-y-2">
                      <div className="p-4 bg-surface-900 border border-surface-800 rounded-xl space-y-3 relative overflow-hidden text-white">
                         <div className="absolute top-0 right-0 w-24 h-24 bg-primary/20 blur-2xl rounded-full" />
                         <div className="flex justify-between items-end">
                            <div className="space-y-1">
                               <p className="text-[8px] font-black text-white/40 uppercase tracking-widest">Total Portfolio Assessment</p>
                               <p className="text-xl font-black tabular-nums tracking-tight">
                                 {formatCurrency(calculations.actualInvestment, settings.currency)}
                               </p>
                            </div>
                            <div className="text-right space-y-1">
                               <p className="text-[8px] font-black text-white/40 uppercase tracking-widest">Allowable Threshold</p>
                               <p className="text-xs font-black text-blue-400 tabular-nums">
                                 {formatCurrency(calculations.allowableInvestment, settings.currency)}
                               </p>
                            </div>
                         </div>
                         
                         <div className="space-y-3">
                            <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/10 p-0.5">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 animate={{ width: `${Math.min(100, (calculations.actualInvestment / calculations.allowableInvestment) * 100)}%` }}
                                 className={cn(
                                   "h-full rounded-full transition-all duration-1000 shadow-lg",
                                   calculations.actualInvestment >= calculations.allowableInvestment ? "bg-success shadow-success/20" : "bg-primary shadow-primary/20"
                                 )}
                               />
                            </div>
                            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest">
                               <span className={cn(calculations.actualInvestment >= calculations.allowableInvestment ? "text-success" : "text-white/40")}>
                                 {calculations.actualInvestment >= calculations.allowableInvestment ? "Limit Reached" : `${((calculations.actualInvestment / calculations.allowableInvestment) * 100).toFixed(1)}% Benchmark`}
                               </span>
                               {calculations.actualInvestment < calculations.allowableInvestment && (
                                 <span className="text-blue-400">Cap: {formatCurrency(calculations.allowableInvestment - calculations.actualInvestment, settings.currency)}</span>
                               )}
                            </div>
                         </div>
                      </div>
                   </div>

                   <button 
                     onClick={() => setIsInvestmentModalOpen(false)}
                     className="w-full btn-primary py-2.5 text-xs font-black tracking-widest shadow-md shadow-primary/20 cursor-pointer flex items-center justify-center text-center font-sans"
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
        className="fixed right-4 bottom-22 md:right-6 md:bottom-6 z-40 bg-primary text-white h-11 w-11 rounded-full flex items-center justify-center shadow-md active:scale-95 hover:scale-105 transition-all outline-none border border-white/10 select-none hover:brightness-110 animate-fade-in cursor-pointer"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Create Tax Reminder"
      >
        <Plus size={18} strokeWidth={3} />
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
               className="relative bg-surface-100 w-full max-w-md rounded-xl shadow-2xl border border-surface-300 overflow-hidden"
             >
                <div className="p-5 sm:p-6 space-y-4">
                   <div className="flex items-center justify-between">
                      <div className="space-y-1">
                         <h3 className="text-lg font-black text-surface-900 tracking-tight">New Reminder</h3>
                         <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest">Set critical date notification</p>
                      </div>
                      <button onClick={() => setIsReminderModalOpen(false)} className="p-2 bg-surface-50 rounded-full hover:bg-danger/10 hover:text-danger hover:scale-105 transition-all cursor-pointer">
                        <X size={18} />
                      </button>
                   </div>

                   <div className="space-y-3">
                      <div className="space-y-3">
                         <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Reminder Title</label>
                         <input 
                           type="text"
                           value={newReminder.title}
                           onChange={(e) => setNewReminder(prev => ({ ...prev, title: e.target.value }))}
                           placeholder="e.g. Return Filing Due Date"
                           className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-xs font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all placeholder:text-surface-300"
                         />
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                           <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Due Date</label>
                           <input 
                             type="date"
                             value={newReminder.dueDate}
                             onChange={(e) => setNewReminder(prev => ({ ...prev, dueDate: e.target.value }))}
                             className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-xs font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all"
                           />
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Estimated Amount</label>
                           <div className="relative group">
                              <div className="absolute inset-y-0 left-2.5 flex items-center text-surface-400">
                                <span className="font-black text-xs">{getCurrencySymbol(settings.currency)}</span>
                              </div>
                              <input 
                                type="number"
                                value={newReminder.amount}
                                onChange={(e) => setNewReminder(prev => ({ ...prev, amount: e.target.value }))}
                                placeholder="0"
                                className="w-full pl-7 pr-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-xs font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all placeholder:text-surface-300"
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
                     className="w-full btn-primary py-2.5 text-xs font-black tracking-widest shadow-md shadow-primary/20 cursor-pointer flex items-center justify-center text-center font-sans disabled:opacity-50 disabled:grayscale"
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

function ResultCard({ 
  label, 
  value, 
  description, 
  icon: IconComponent, 
  colorSuite 
}: { 
  label: string; 
  value: string; 
  description?: string; 
  icon: React.ComponentType<{ size?: number; className?: string }>; 
  colorSuite: { bg: string; text: string; iconBg: string; iconText: string; border: string } 
}) {
  return (
    <div className={cn(
      "p-3.5 rounded-xl border flex flex-col justify-between transition-all hover:shadow-md cursor-pointer group/card",
      colorSuite.bg,
      colorSuite.border
    )}>
      <div className="flex items-center justify-between gap-2.5 mb-2.5">
        <div className={cn("p-1.5 rounded-lg shrink-0 transition-colors", colorSuite.iconBg, colorSuite.iconText)}>
          <IconComponent size={14} className="group-hover/card:scale-110 transition-transform" />
        </div>
        {description && (
          <span className="text-[9px] font-black text-surface-400 dark:text-surface-500 uppercase tracking-widest text-right truncate max-w-[120px]">
            {description}
          </span>
        )}
      </div>
      <div>
         <p className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest leading-none mb-1">{label}</p>
         <p className={cn("text-lg sm:text-xl font-black tabular-nums tracking-tight leading-none", colorSuite.text)}>
           {value}
         </p>
      </div>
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

function InvestmentInput({ 
  label, 
  value, 
  onChange, 
  cap, 
  max 
}: { 
  label: string; 
  value: string; 
  onChange: (v: string) => void; 
  cap?: string; 
  max?: number 
}) {
  const { settings } = useApp();
  const numericValue = parseFloat(value) || 0;
  const sliderMax = max || 1000000;
  
  // Custom colorful visual identity for each investment type
  const config = useMemo(() => {
    const l = label.toLowerCase();
    if (l.includes("savings")) {
      return { icon: TrendingUp, color: "text-amber-600 dark:text-amber-400", progressBg: "bg-amber-500", badgeBg: "bg-amber-500/10", hoverBorder: "hover:border-amber-500/35" };
    }
    if (l.includes("insurance")) {
      return { icon: ShieldCheck, color: "text-rose-600 dark:text-rose-400", progressBg: "bg-rose-500", badgeBg: "bg-rose-500/10", hoverBorder: "hover:border-rose-500/35" };
    }
    if (l.includes("dps") || l.includes("pension")) {
      return { icon: Clock, color: "text-indigo-600 dark:text-indigo-400", progressBg: "bg-indigo-500", badgeBg: "bg-[#7C4DFF]/10", hoverBorder: "hover:border-[#7C4DFF]/35" };
    }
    if (l.includes("share") || l.includes("market") || l.includes("stock")) {
      return { icon: Sparkles, color: "text-purple-600 dark:text-purple-400", progressBg: "bg-purple-500", badgeBg: "bg-purple-500/10", hoverBorder: "hover:border-purple-500/35" };
    }
    if (l.includes("pf") || l.includes("provident")) {
      return { icon: FileText, color: "text-blue-600 dark:text-blue-400", progressBg: "bg-blue-500", badgeBg: "bg-blue-500/10", hoverBorder: "hover:border-blue-500/35" };
    }
    return { icon: Calculator, color: "text-surface-600", progressBg: "bg-primary", badgeBg: "bg-surface-200/50", hoverBorder: "hover:border-primary/30" };
  }, [label]);

  const IconComponent = config.icon;

  return (
    <div className={cn(
      "space-y-3 p-3.5 bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-700/50 rounded-2xl group transition-all shrink-0 shadow-sm",
      config.hoverBorder
    )}>
       <div className="flex justify-between items-center px-0.5">
          <div className="flex items-center gap-2 min-w-0">
             <div className={cn("p-1.5 rounded-lg shrink-0", config.badgeBg, config.color)}>
                <IconComponent size={13} className="shrink-0" />
             </div>
             <div className="space-y-0.5 min-w-0">
                <label className="text-[10px] font-black text-surface-800 dark:text-surface-200 uppercase tracking-wide truncate block">{label}</label>
                {cap && <p className="text-[8px] font-bold text-danger uppercase tracking-tight leading-none">{cap}</p>}
             </div>
          </div>
          <span className="text-xs font-black text-surface-900 dark:text-surface-100 truncate shrink-0 tabular-nums">
            {formatCurrency(numericValue, settings.currency)}
          </span>
       </div>
       
       <div className="space-y-3">
         {/* Custom Colorful Percentage Micro Slider Meter */}
         <div className="space-y-1">
           <div className="relative h-1.5 bg-surface-200 dark:bg-surface-300 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (numericValue / sliderMax) * 100)}%` }}
                className={cn(
                  "h-full rounded-full transition-all duration-300 shadow-sm",
                  numericValue >= sliderMax && max ? "bg-danger" : config.progressBg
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
           <div className="flex justify-between items-center text-[7.5px] font-bold text-surface-400 px-0.5 uppercase tracking-wider">
             <span>Min: 0</span>
             <span>Max: {formatCurrency(sliderMax, settings.currency)}</span>
           </div>
         </div>
         
         {/* Direct Input Field Overlay */}
         <div className="relative group/input">
            <div className={cn(
              "absolute inset-y-0 left-3 flex items-center text-surface-400 transition-all duration-300 pointer-events-none",
              value ? "opacity-0 translate-x-1.5" : "opacity-100"
            )}>
              <span className="font-extrabold text-[10px]">{getCurrencySymbol(settings.currency)}</span>
            </div>
            <input 
              type="number"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Enter manual amount..."
              className="w-full pl-6 pr-4 py-1.5 bg-surface-50 dark:bg-surface-100 border border-surface-300 dark:border-surface-700/50 rounded-lg text-xs font-bold text-surface-900 dark:text-surface-100 focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none placeholder:text-surface-400 dark:placeholder:text-surface-500"
            />
         </div>

         {/* Precision Quick Action Buttons panel */}
         <div className="flex flex-wrap items-center gap-1 pt-0.5">
           <button 
             type="button"
             onClick={() => onChange('')} 
             className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-surface-400 bg-surface-200/50 hover:bg-danger/10 hover:text-danger rounded transition-all cursor-pointer select-none"
           >
             Clear
           </button>
           <button 
             type="button"
             onClick={() => {
               const val = numericValue + 10000;
               onChange((max ? Math.min(max, val) : val).toString());
             }} 
             className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-surface-600 dark:text-surface-300 bg-surface-200/50 hover:bg-primary/10 hover:text-primary rounded transition-all cursor-pointer select-none"
           >
             +10K
           </button>
           <button 
             type="button"
             onClick={() => {
               const val = numericValue + 50000;
               onChange((max ? Math.min(max, val) : val).toString());
             }} 
             className="px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-surface-600 dark:text-surface-300 bg-surface-200/50 hover:bg-primary/10 hover:text-primary rounded transition-all cursor-pointer select-none"
           >
             +50K
           </button>
           {max && (
             <button 
               type="button"
               onClick={() => onChange(max.toString())} 
               className={cn(
                 "px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider rounded transition-all cursor-pointer select-none",
                 numericValue >= max 
                   ? "bg-success/20 text-success font-black" 
                   : "bg-primary/10 text-primary hover:bg-primary hover:text-white"
               )}
             >
               Max Cap
             </button>
           )}
         </div>
       </div>
    </div>
  );
}
