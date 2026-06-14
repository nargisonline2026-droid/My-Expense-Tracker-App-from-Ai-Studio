import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Plus, 
  Calendar, 
  MessageSquare, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  ArrowUpRight, 
  ArrowDownLeft,
  X,
  CreditCard,
  History,
  AlertCircle,
  Calculator,
  Percent,
  Search,
  Maximize2,
  Minimize2,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn, formatCurrency, getCurrencySymbol } from '../lib/utils';

export function LoanManager() {
  const { loans, loanRepayments, addLoan, updateLoan, deleteLoan, addLoanRepayment, deleteLoanRepayment, settings } = useApp();
  const [activeTab, setActiveTab] = useState<'LENT' | 'BORROWED'>('LENT');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loanType, setLoanType] = useState<'LENT' | 'BORROWED'>('LENT');
  const [repaymentTarget, setRepaymentTarget] = useState<string | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');
  
  // High density layout & search filters (aligns with compact design request)
  const [searchTerm, setSearchTerm] = useState('');
  const [isCompactView, setIsCompactView] = useState(true);

  // Interest Calculator state
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [calcPrincipal, setCalcPrincipal] = useState('10000');
  const [calcRate, setCalcRate] = useState('8.5');
  const [calcTenure, setCalcTenure] = useState('12');
  const [calcTenureType, setCalcTenureType] = useState<'MONTHS' | 'YEARS'>('MONTHS');
  const [calcInterestType, setCalcInterestType] = useState<'EMI' | 'SIMPLE'>('EMI');

  // Input states for form drafting (to auto-fill from calculator)
  const [formPersonName, setFormPersonName] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Real-time Interest Calculation Model
  const calculatorResults = useMemo(() => {
    const P = parseFloat(calcPrincipal) || 0;
    const annualR = parseFloat(calcRate) || 0;
    const T = parseFloat(calcTenure) || 0;
    
    const totalMonths = calcTenureType === 'YEARS' ? T * 12 : T;
    const totalYears = calcTenureType === 'YEARS' ? T : T / 12;

    if (P <= 0 || annualR <= 0 || totalMonths <= 0) {
      return {
        monthlyPayment: 0,
        totalInterest: 0,
        totalPayable: P,
        principalPercent: 100,
        interestPercent: 0
      };
    }

    let monthlyPayment = 0;
    let totalInterest = 0;
    let totalPayable = 0;

    if (calcInterestType === 'EMI') {
      const r = annualR / 12 / 100;
      if (r === 0) {
        monthlyPayment = P / totalMonths;
        totalPayable = P;
        totalInterest = 0;
      } else {
        monthlyPayment = P * r * Math.pow(1 + r, totalMonths) / (Math.pow(1 + r, totalMonths) - 1);
        totalPayable = monthlyPayment * totalMonths;
        totalInterest = totalPayable - P;
      }
    } else {
      totalInterest = (P * annualR * totalYears) / 100;
      totalPayable = P + totalInterest;
      monthlyPayment = totalPayable / totalMonths;
    }

    const sum = totalPayable || 1;
    const principalPercent = (P / sum) * 100;
    const interestPercent = (totalInterest / sum) * 100;

    return {
      monthlyPayment,
      totalInterest,
      totalPayable,
      principalPercent,
      interestPercent
    };
  }, [calcPrincipal, calcRate, calcTenure, calcTenureType, calcInterestType]);

  // Loan Processing
  const processedLoans = useMemo(() => {
    return loans.map(loan => {
      const repayments = loanRepayments.filter(r => r.loanId === loan.id);
      const totalRepaid = repayments.reduce((sum, r) => sum + r.amount, 0);
      const remainingBalance = loan.totalAmount - totalRepaid;
      return {
        ...loan,
        totalRepaid,
        remainingBalance,
        progress: loan.totalAmount > 0 ? (totalRepaid / loan.totalAmount) * 100 : 0,
        repayments
      };
    }).filter(l => {
      const matchesTab = l.type === activeTab;
      const matchesSearch = l.personName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            (l.notes || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [loans, loanRepayments, activeTab, searchTerm]);

  const handleAddLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    addLoan({
      personName: formData.get('personName') as string,
      totalAmount: parseFloat(formData.get('totalAmount') as string),
      type: loanType,
      date: new Date().toISOString(),
      dueDate: formData.get('dueDate') as string,
      isSettled: false,
      notes: formData.get('notes') as string
    });
    setActiveTab(loanType);
    setIsAddModalOpen(false);
  };

  const handleRepayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repaymentTarget || !repaymentAmount) return;

    addLoanRepayment({
      loanId: repaymentTarget,
      amount: parseFloat(repaymentAmount),
      date: new Date().toISOString()
    });

    // Check if fully repaid and auto-settle if reasonable? 
    // Usually manual settle is safer as per request.
    
    setRepaymentTarget(null);
    setRepaymentAmount('');
  };

  return (
    <div id="loan-manager-container" className="space-y-3 pb-24 md:pb-8">
      {/* Header & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 card-professional p-3 sm:p-4">
        <div>
          <span className="text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/15">Lending & Borrowing Ledger</span>
          <h2 id="loan-manager-title" className="text-2xl font-black text-surface-900 tracking-tight mt-1">Loan Manager</h2>
        </div>
        <button
          onClick={() => setIsCalculatorOpen(!isCalculatorOpen)}
          className={cn(
            "flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer select-none active:scale-95",
            isCalculatorOpen 
              ? "bg-primary text-white border-primary shadow-sm hover:brightness-105" 
              : "bg-surface-100 hover:bg-surface-200 text-surface-700 hover:text-primary border-surface-300 dark:border-surface-400/20"
          )}
        >
          <Calculator size={15} strokeWidth={2.5} />
          {isCalculatorOpen ? 'Hide Calculator' : 'Interest Calculator'}
        </button>
      </div>

      {/* Dedicated Loan Interest Calculator */}
      <AnimatePresence>
        {isCalculatorOpen && (
          <motion.div
            id="interest-calculator-panel"
            initial={{ opacity: 0, height: 0, y: -15 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -15 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="overflow-hidden"
          >
            <div className="card-professional p-3.5 sm:p-4 bg-surface-100 dark:bg-surface-100 border border-surface-300 dark:border-surface-200/40 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8.5 h-8.5 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                    <Calculator size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-surface-900 tracking-tight">Interest Calculator</h3>
                    <p className="text-[8.5px] font-bold text-surface-500 uppercase tracking-widest mt-0.5">Simple & reducing-balance emi simulation</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsCalculatorOpen(false)}
                  className="p-1 px-1.5 hover:bg-surface-200 dark:hover:bg-surface-300 rounded-lg transition-all text-surface-400 hover:text-surface-900 cursor-pointer"
                >
                  <X size={14} strokeWidth={2.5} />
                </button>
              </div>

              {/* Calculator Form & Results Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                
                {/* Inputs Area - Col 7 */}
                <div className="lg:col-span-12 xl:col-span-7 space-y-3.5">
                  {/* Selectors for Type */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Interest Method</label>
                      <div className="flex p-0.5 bg-surface-200 dark:bg-surface-300 rounded-lg border border-surface-300/60 dark:border-surface-400/20">
                        <button
                          type="button"
                          onClick={() => setCalcInterestType('EMI')}
                          className={cn(
                            "flex-1 text-center py-1 rounded text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer",
                            calcInterestType === 'EMI' 
                              ? "bg-primary text-white shadow-sm font-black" 
                              : "text-surface-600 hover:text-primary hover:bg-primary/5"
                          )}
                        >
                          Reducing (EMI)
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalcInterestType('SIMPLE')}
                          className={cn(
                            "flex-1 text-center py-1 rounded text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer",
                            calcInterestType === 'SIMPLE' 
                              ? "bg-primary text-white shadow-sm font-black" 
                              : "text-surface-600 hover:text-primary hover:bg-primary/5"
                          )}
                        >
                          Simple
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Tenure Unit</label>
                      <div className="flex p-0.5 bg-surface-200 dark:bg-surface-300 rounded-lg border border-surface-300/60 dark:border-surface-400/20">
                        <button
                          type="button"
                          onClick={() => setCalcTenureType('MONTHS')}
                          className={cn(
                            "flex-1 text-center py-1 rounded text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer",
                            calcTenureType === 'MONTHS' 
                              ? "bg-primary text-white shadow-sm font-black" 
                              : "text-surface-600 hover:text-primary hover:bg-primary/5"
                          )}
                        >
                          Months
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalcTenureType('YEARS')}
                          className={cn(
                            "flex-1 text-center py-1 rounded text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer",
                            calcTenureType === 'YEARS' 
                              ? "bg-primary text-white shadow-sm font-black" 
                              : "text-surface-600 hover:text-primary hover:bg-primary/5"
                          )}
                        >
                          Years
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Calculator Input Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Principal Amount */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Principal</label>
                      <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-primary font-black text-xs">
                          {getCurrencySymbol(settings.currency)}
                        </div>
                        <input
                          type="number"
                          step="any"
                          value={calcPrincipal}
                          onChange={(e) => setCalcPrincipal(e.target.value)}
                          placeholder="0"
                          className="w-full font-bold bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-lg pl-7 pr-3 py-1.5 text-xs text-surface-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-surface-400"
                        />
                      </div>
                    </div>

                    {/* Interest Rate */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">Annual Rate</label>
                      <div className="relative">
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-500 font-bold text-[9px]">
                          % p.a.
                        </div>
                        <input
                          type="number"
                          step="0.05"
                          value={calcRate}
                          onChange={(e) => setCalcRate(e.target.value)}
                          placeholder="0.00"
                          className="w-full font-bold bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-lg pl-3 pr-11 py-1.5 text-xs text-surface-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-surface-400"
                        />
                      </div>
                    </div>

                    {/* Tenure */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-0.5">
                        Tenure ({calcTenureType === 'YEARS' ? 'Y' : 'M'})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={calcTenure}
                        onChange={(e) => setCalcTenure(e.target.value)}
                        placeholder="0"
                        className="w-full font-bold bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-lg px-3 py-1.5 text-xs text-surface-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-surface-400"
                      />
                    </div>
                  </div>

                  {/* Preset Helper Chips for Speed Drafting */}
                  <div className="space-y-1.5 pt-0.5 border-t border-surface-200 dark:border-surface-300/40">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[8px] font-black text-surface-400 uppercase tracking-wider mr-1">Tenure values:</span>
                      {[
                        { label: '6m', months: 6 },
                        { label: '12m', months: 12 },
                        { label: '24m', months: 24 },
                        { label: '3y', months: 36 },
                        { label: '5y', months: 60 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setCalcTenureType('MONTHS');
                            setCalcTenure(preset.months.toString());
                          }}
                          className="px-2 py-0.5 text-[9px] font-extrabold uppercase bg-surface-250 hover:bg-surface-300 dark:bg-surface-300 dark:hover:bg-surface-400 border border-surface-300/40 dark:border-surface-405/10 rounded text-surface-800 active:scale-95 transition-all cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[8px] font-black text-surface-400 uppercase tracking-wider mr-2">Rate values:</span>
                      {['5', '8.5', '10', '12', '15'].map((rPreset) => (
                        <button
                          key={rPreset}
                          type="button"
                          onClick={() => setCalcRate(rPreset)}
                          className="px-2 py-0.5 text-[9px] font-extrabold uppercase bg-surface-250 hover:bg-surface-300 dark:bg-surface-300 dark:hover:bg-surface-400 border border-surface-300/40 dark:border-surface-405/10 rounded text-surface-800 active:scale-95 transition-all cursor-pointer"
                        >
                          {rPreset}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Outputs Panel - Col 5 */}
                <div className="lg:col-span-12 xl:col-span-5 bg-surface-150 dark:bg-surface-200 p-3.5 rounded-xl border border-surface-300 dark:border-surface-400/20 space-y-3">
                  <div className="space-y-0.5">
                    <p className="text-[8.5px] font-black text-surface-500 uppercase tracking-widest">Monthly Repayment</p>
                    <p className="text-xl sm:text-2xl font-black text-primary dark:text-primary tracking-tight font-sans">
                      {formatCurrency(calculatorResults.monthlyPayment, settings.currency)}
                      <span className="text-[10px] font-black text-surface-400 uppercase tracking-wider ml-1">/ mo</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-b border-surface-250 dark:border-surface-400/15 py-2.5">
                    <div>
                      <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest mb-0.5">Total Interest</p>
                      <p className="text-sm font-black text-danger font-mono tracking-tight">
                        {formatCurrency(calculatorResults.totalInterest, settings.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest mb-0.5">Total Outflow</p>
                      <p className="text-sm font-black text-surface-900 font-mono tracking-tight">
                        {formatCurrency(calculatorResults.totalPayable, settings.currency)}
                      </p>
                    </div>
                  </div>

                  {/* Ratio bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[8px] font-black text-surface-500 uppercase tracking-wider">
                      <span>Principal: {calculatorResults.principalPercent.toFixed(0)}%</span>
                      <span>Interest: {calculatorResults.interestPercent.toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 bg-surface-300/50 dark:bg-surface-300 rounded-full overflow-hidden flex">
                      <div 
                        style={{ width: `${calculatorResults.principalPercent}%` }} 
                        className="bg-primary h-full transition-all duration-350" 
                        title="Principal"
                      />
                      <div 
                        style={{ width: `${calculatorResults.interestPercent}%` }} 
                        className="bg-rose-500 h-full transition-all duration-350" 
                        title="Interest"
                      />
                    </div>
                  </div>

                  {/* Export Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      setFormAmount(calcPrincipal);
                      const totalMonths = calcTenureType === 'YEARS' ? parseFloat(calcTenure) * 12 : parseFloat(calcTenure);
                      const futureDate = new Date();
                      futureDate.setMonth(futureDate.getMonth() + (isNaN(totalMonths) ? 1 : Math.round(totalMonths)));
                      setFormDueDate(futureDate.toISOString().split('T')[0]);
                      
                      const computedTotal = calculatorResults.totalPayable.toFixed(2);
                      setFormNotes(
                        `Calculated with interest-calc. Principal: ${calcPrincipal}, Rate: ${calcRate}%, Tenure: ${calcTenure} ${calcTenureType.toLowerCase()}, Mode: ${calcInterestType}. Interest: ${calculatorResults.totalInterest.toFixed(2)}. Total Payable: ${computedTotal}.`
                      );
                      setLoanType(activeTab);
                      setIsAddModalOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-primary hover:bg-primary/95 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-widest rounded-lg transition-all shadow-sm active:scale-[0.98] select-none cursor-pointer"
                  >
                    <Plus size={12} strokeWidth={3} />
                    Apply To New Entry
                  </button>
                </div>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Screen-specific FAB at standard positions */}
      <button 
        id="add-loan-button"
        onClick={() => { 
          setFormPersonName('');
          setFormDueDate('');
          setFormAmount('');
          setFormNotes('');
          setLoanType(activeTab);
          setIsAddModalOpen(true); 
        }}
        className={cn(
          "fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 hover:scale-105 hover:brightness-110 cursor-pointer border border-white/20 select-none",
          activeTab === 'LENT' 
            ? "bg-primary text-white" 
            : "bg-danger text-white"
        )}
        style={{
          boxShadow: activeTab === 'LENT' 
            ? `0 10px 25px -4px rgba(41, 98, 255, 0.4)` 
            : `0 10px 25px -4px rgba(255, 82, 82, 0.4)`
        }}
        title="Add Loan Record"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* Tighter Combined Sticky Toolbar */}
      <div className="flex flex-col gap-2.5 card-professional p-2.5 sm:p-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Segmented Tab Controls (Receivable vs Payable) */}
          <div id="loan-types-segmented" className="flex flex-row bg-surface-200 dark:bg-surface-300 border border-surface-300/40 rounded-xl p-1 gap-1 items-center shrink-0 w-full md:w-auto overflow-x-auto scrollbar-hide">
            <button 
              onClick={() => setActiveTab('LENT')}
              className={cn(
                "flex-1 md:flex-initial px-4 py-2 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 select-none whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5",
                activeTab === 'LENT' 
                  ? "bg-primary text-white font-black shadow-sm" 
                  : "text-surface-600 dark:text-surface-400 hover:text-primary dark:hover:text-primary hover:bg-surface-150/50"
              )}
            >
              <ArrowUpRight size={13} strokeWidth={2.5} />
              Receivable
              <span className={cn(
                "px-1.5 py-0.2 text-[8px] font-black rounded-full leading-none",
                activeTab === 'LENT' ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
              )}>
                {loans.filter(l => l.type === 'LENT' && !l.isSettled).length}
              </span>
            </button>
            <button 
              onClick={() => setActiveTab('BORROWED')}
              className={cn(
                "flex-1 md:flex-initial px-4 py-2 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 select-none whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5",
                activeTab === 'BORROWED' 
                  ? "bg-danger text-white font-black shadow-sm" 
                  : "text-surface-600 dark:text-surface-400 hover:text-danger dark:hover:text-danger hover:bg-surface-150/50"
              )}
            >
              <ArrowDownLeft size={13} strokeWidth={2.5} />
              Payable
              <span className={cn(
                "px-1.5 py-0.2 text-[8px] font-black rounded-full leading-none",
                activeTab === 'BORROWED' ? "bg-white/20 text-white" : "bg-danger/10 text-danger"
              )}>
                {loans.filter(l => l.type === 'BORROWED' && !l.isSettled).length}
              </span>
            </button>
          </div>

          {/* Filters, Search, and Density Toggle */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
            {/* Search Input styled with centered text and simple label */}
            <div className="relative w-full sm:w-[200px] md:w-[220px] group">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary transition-colors pointer-events-none" />
              <input 
                type="text"
                placeholder="Search"
                className="input-standard pl-8 text-center h-8.5 text-xs py-1 w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* View Style Options representing Standard & Minimize with customized colors */}
            <div className="flex bg-surface-200 dark:bg-surface-300 border border-surface-300/40 rounded-xl p-0.5 gap-0.5 items-center shrink-0 w-full sm:w-auto">
              <button
                onClick={() => setIsCompactView(false)}
                className={cn(
                  "flex-1 sm:flex-initial px-3 h-7.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 select-none whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer",
                  !isCompactView 
                    ? "bg-[#1e85f7] text-white shadow-sm font-black" 
                    : "text-surface-600 dark:text-surface-400 hover:bg-surface-150/50"
                )}
                title="Standard View Layout"
              >
                <Maximize2 size={10} strokeWidth={2.5} />
                <span>Standard View</span>
              </button>
              <button
                onClick={() => setIsCompactView(true)}
                className={cn(
                  "flex-1 sm:flex-initial px-3 h-7.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 select-none whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer",
                  isCompactView 
                    ? "bg-[#810B38] text-white shadow-sm font-black" 
                    : "text-surface-600 dark:text-surface-400 hover:bg-surface-150/50"
                )}
                title="Minimize View Layout"
              >
                <Minimize2 size={10} strokeWidth={2.5} />
                <span>Minimize View</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Loan List Block */}
      <div className={cn("space-y-4 pb-12", isCompactView ? "space-y-2" : "space-y-4")}>
        {/* Desktop Table View (Aligned with "All types View" Transactions list layout) */}
        <div className="hidden md:block card-professional !p-0 overflow-hidden border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 shadow-sm rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-50 dark:bg-surface-950/20 border-b border-surface-200 dark:border-surface-850">
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Due Date</th>
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Person / Entity</th>
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Progress</th>
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Notes</th>
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest text-right", isCompactView ? "py-2" : "py-3")}>Principal</th>
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest text-right", isCompactView ? "py-2" : "py-3")}>Balance</th>
                  <th className={cn("px-4 text-[10px] font-black text-surface-500 uppercase tracking-widest text-right", isCompactView ? "py-2" : "py-3")}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                {processedLoans.map((loan) => {
                  const isOverdue = new Date(loan.dueDate) < new Date() && !loan.isSettled;
                  return (
                    <tr 
                      key={loan.id}
                      className={cn(
                        "hover:bg-surface-5 group transition-all",
                        loan.isSettled && "opacity-60 bg-surface-50/10 dark:bg-surface-900/5",
                        isCompactView ? "border-b border-surface-150/60 dark:border-surface-800" : "border-b border-surface-200/80 dark:border-surface-850"
                      )}
                    >
                      {/* Due Date */}
                      <td className={cn("px-4 whitespace-nowrap font-bold", isCompactView ? "py-1.5 text-[10px]" : "py-3 text-xs")}>
                        <div className="flex flex-col">
                          <span className={cn(
                            "font-black tracking-tight",
                            isOverdue ? "text-danger" : "text-surface-700 dark:text-surface-300"
                          )}>
                            {new Date(loan.dueDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                          </span>
                          {!isCompactView && (
                            <span className="text-[8px] font-bold text-surface-400 mt-0.5 uppercase tracking-wide">
                              Created {new Date(loan.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Person / Entity */}
                      <td className="px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-2.5 h-2.5 rounded-full shrink-0 shadow-sm",
                            loan.type === 'LENT' ? "bg-primary" : "bg-danger"
                          )} />
                          <span className={cn("font-black text-surface-900 dark:text-white tracking-tightHeading", isCompactView ? "text-[11px]" : "text-xs")}>
                            {loan.personName}
                          </span>
                          {loan.isSettled && (
                            <span className="inline-flex px-1.5 py-0.2 bg-success/10 text-success text-[7px] font-black uppercase rounded tracking-wider leading-none">
                              Settled
                            </span>
                          )}
                          {isOverdue && (
                            <span className="inline-flex px-1.5 py-0.2 bg-danger/10 text-danger text-[7px] font-black uppercase rounded tracking-wider leading-none">
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Settlement Progress */}
                      <td className="px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <span className="text-[9px] font-black text-surface-700 dark:text-surface-300 tabular-nums">
                            {loan.progress.toFixed(0)}%
                          </span>
                          <div className="w-14 h-1.5 bg-surface-200 dark:bg-surface-800 rounded-full overflow-hidden shrink-0">
                            <div 
                              style={{ width: `${Math.min(100, loan.progress)}%` }} 
                              className={cn("h-full rounded-full", loan.type === 'LENT' ? "bg-primary" : "bg-danger")}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Notes / Context */}
                      <td className="px-4">
                        <p className={cn(
                          "truncate font-medium text-surface-500 dark:text-surface-400 hover:text-surface-900 dark:hover:text-white transition-colors leading-normal",
                          isCompactView ? "text-[10px] max-w-[140px]" : "text-[11px] max-w-[240px]"
                        )} title={loan.notes}>
                          {loan.notes || <span className="opacity-30 italic font-normal">No context notes</span>}
                        </p>
                      </td>

                      {/* Face Value (Principal) */}
                      <td className="px-4 whitespace-nowrap text-right font-black tabular-nums tracking-tight">
                        <span className={cn("text-surface-500", isCompactView ? "text-[10px]" : "text-sm")}>
                          {formatCurrency(loan.totalAmount, settings.currency)}
                        </span>
                      </td>

                      {/* Standing Balance */}
                      <td className="px-4 whitespace-nowrap text-right font-black tabular-nums tracking-tight">
                        <span className={cn(
                          isCompactView ? "text-[11px]" : "text-xs sm:text-sm",
                          loan.isSettled ? "text-success" : loan.type === 'LENT' ? "text-primary" : "text-danger"
                        )}>
                          {formatCurrency(loan.remainingBalance, settings.currency)}
                        </span>
                      </td>

                      {/* Quick Actions column */}
                      <td className="px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button 
                            onClick={() => setRepaymentTarget(loan.id)}
                            disabled={loan.isSettled || loan.remainingBalance <= 0}
                            title="Record payment toward loan balance"
                            className={cn(
                              "p-1 px-2 rounded font-black text-[9px] uppercase tracking-wider transition-all select-none",
                              loan.isSettled || loan.remainingBalance <= 0
                                ? "text-surface-300 dark:text-surface-700 cursor-not-allowed bg-surface-100/50"
                                : "text-primary hover:bg-primary/10 bg-primary/5 active:scale-95 cursor-pointer"
                            )}
                          >
                            Repay
                          </button>
                          
                          {!loan.isSettled && (
                            <button 
                              onClick={() => updateLoan(loan.id, { isSettled: true })}
                              title="Set balance to zero and mark settled"
                              className="p-1 px-2 rounded font-black text-[9px] uppercase tracking-wider text-success hover:bg-success/10 bg-success/5 active:scale-95 transition-all cursor-pointer"
                            >
                              Settle
                            </button>
                          )}

                          <button 
                            onClick={() => {
                              if (window.confirm("Are you sure you want to delete this loan record?")) {
                                deleteLoan(loan.id);
                              }
                            }}
                            title="Delete transaction ledger entry"
                            className="p-1 text-surface-400 hover:text-danger hover:bg-danger/5 rounded transition-all shrink-0 active:scale-90 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile View Stack (Optimized for space-conscious, neat items) */}
        <div className={cn("md:hidden", isCompactView ? "space-y-2" : "space-y-3")}>
          {processedLoans.map((loan) => (
            <LoanCard
              key={loan.id}
              loan={loan}
              settings={settings}
              onRepay={() => setRepaymentTarget(loan.id)}
              onSettle={() => updateLoan(loan.id, { isSettled: true })}
              onDelete={() => {
                if (window.confirm("Are you sure you want to delete this loan entry?")) {
                  deleteLoan(loan.id);
                }
              }}
              isCompact={isCompactView}
            />
          ))}
        </div>

        {/* Empty State */}
        {processedLoans.length === 0 && (
          <div className="card-professional py-16 text-center border-dashed border-2 border-surface-200 dark:border-surface-800">
             <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center">
                   <Clock size={32} className="text-surface-300" strokeWidth={1} />
                </div>
                <div>
                  <p className="font-black text-surface-900 text-lg tracking-tight">No Commitments Found</p>
                  <p className="text-xs text-surface-500 mt-1 max-w-sm mx-auto leading-relaxed">Adjust your filters, change standard tabs, or draft a new record to get started.</p>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Add Loan Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-surface-100 dark:bg-surface-100 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col h-auto max-h-[92vh] border border-surface-300 dark:border-surface-400/20"
            >
              <div className="flex-1 p-5 sm:p-7 overflow-y-auto scrollbar-hide relative pb-8">
                {/* Modal Header */}
                <div className="flex items-center justify-between mb-5 sticky top-0 bg-surface-100/95 dark:bg-surface-100/100 backdrop-blur-md z-20 py-1 -mt-2">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-surface-800 dark:text-surface-900 tracking-tight">
                      New Loan Entry
                    </h2>
                    <p className="text-[9px] sm:text-[10px] font-black text-primary uppercase tracking-widest mt-1">
                      {loanType === 'LENT' ? 'RECEIVABLE (LENT)' : 'PAYABLE (BORROWED)'}
                    </p>
                  </div>
                  <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-surface-200 dark:hover:bg-surface-300 rounded-xl transition-all text-surface-500 hover:text-surface-900 cursor-pointer active:scale-90">
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                <form onSubmit={handleAddLoan} className="space-y-5 relative z-10">
                  {/* Styled Segmented Type Pills (similar to Expense/Income pills in transaction entry form) */}
                  <div className="space-y-2">
                    <label className="text-[10px] sm:text-[11px] font-black text-surface-600 dark:text-surface-400 uppercase tracking-widest px-0.5">Loan Class / Intent</label>
                    <div className="flex p-1 bg-surface-200 dark:bg-surface-300 rounded-xl w-full border border-surface-300/40 dark:border-surface-400/10">
                      {[
                        { id: 'LENT', label: 'Receivable' },
                        { id: 'BORROWED', label: 'Payable' }
                      ].map((t) => {
                        const isActive = loanType === t.id;
                        let activeStyle = "";
                        let hoverStyle = "";

                        if (t.id === 'LENT') {
                          activeStyle = "bg-primary text-white shadow-md ring-1 shadow-primary/10 ring-primary/20";
                          hoverStyle = "text-surface-600 dark:text-surface-300 hover:text-primary dark:hover:text-primary hover:bg-primary/5 dark:hover:bg-primary/5";
                        } else {
                          activeStyle = "bg-rose-600 text-white shadow-md ring-1 shadow-rose-600/10 ring-rose-500/20";
                          hoverStyle = "text-surface-600 dark:text-surface-300 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-rose-500/5";
                        }

                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setLoanType(t.id as 'LENT' | 'BORROWED')}
                            className={cn(
                              "flex-1 text-center py-2.5 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 select-none cursor-pointer",
                              isActive ? activeStyle : hoverStyle
                            )}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2-Column Responsive Meta Grid (Person + Due Date) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Person Name Input Fields */}
                    <div className="space-y-2">
                      <label className="text-[10px] sm:text-[11px] font-black text-surface-600 dark:text-surface-400 uppercase tracking-widest px-0.5">Person / Entity Name</label>
                      <input 
                        name="personName"
                        required
                        placeholder="Who is involved?"
                        type="text"
                        value={formPersonName}
                        onChange={(e) => setFormPersonName(e.target.value)}
                        className="w-full font-bold bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-xl px-4 py-3 text-xs sm:text-sm text-surface-900 dark:text-surface-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-surface-400 dark:placeholder:text-surface-500"
                      />
                    </div>

                    {/* Commitment Due Date Field */}
                    <div className="space-y-2">
                      <label className="text-[10px] sm:text-[11px] font-black text-surface-600 dark:text-surface-400 uppercase tracking-widest px-0.5">Commitment Due Date</label>
                      <input 
                        name="dueDate"
                        type="date"
                        required
                        value={formDueDate}
                        onChange={(e) => setFormDueDate(e.target.value)}
                        className="w-full font-bold bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-xl px-4 py-3 text-xs sm:text-sm text-surface-900 dark:text-surface-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Principal Amount Input (Highly styled numeric input with premium localized currency symbol badge) */}
                  <div className="space-y-2">
                    <label className="text-[10px] sm:text-[11px] font-black text-surface-600 dark:text-surface-400 uppercase tracking-widest px-0.5">Principal Amount</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center pr-3 border-r border-surface-300 dark:border-surface-400/25 pointer-events-none h-6">
                        <span className="text-primary dark:text-primary font-black text-lg sm:text-xl">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        name="totalAmount"
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        pattern="[0-9]*"
                        required
                        placeholder="0.00"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                        className="w-full bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-2xl pl-16 pr-4 py-3.5 text-xl sm:text-2xl font-black text-surface-900 dark:text-surface-900 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all tabular-nums placeholder:text-surface-400 dark:placeholder:text-surface-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Context / Notes Field */}
                  <div className="space-y-2">
                    <label className="text-[10px] sm:text-[11px] font-black text-surface-600 dark:text-surface-400 uppercase tracking-widest px-0.5 font-sans">Notes / Context Details</label>
                    <textarea 
                      name="notes"
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full font-medium bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-xl px-4 py-3 text-xs sm:text-sm text-surface-900 dark:text-surface-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 min-h-[80px] resize-none leading-relaxed placeholder:text-surface-400 dark:placeholder:text-surface-500"
                      placeholder="Operational details, terms, or context..."
                      maxLength={2000}
                    />
                  </div>

                  {/* Inline Action Buttons directly in form - styled exactly like transactions form */}
                  <div className="flex flex-row gap-3 pt-3">
                    <button 
                      type="submit"
                      className="flex-1 py-3.5 px-4 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all duration-150 bg-primary hover:bg-primary/90 active:scale-[0.98] text-white shadow-md shadow-primary/10 select-none cursor-pointer"
                    >
                      Confirm Loan Entry
                    </button>
                    <button 
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="w-[105px] shrink-0 py-3.5 px-3 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all duration-150 border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-white active:scale-[0.98] select-none cursor-pointer"
                    >
                      Discard
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Repayment Modal */}
      <AnimatePresence>
        {repaymentTarget && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRepaymentTarget(null)}
              className="absolute inset-0"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-surface-100 dark:bg-surface-100 w-full max-w-sm rounded-[24px] overflow-hidden shadow-2xl relative border border-surface-300 dark:border-surface-400/20"
            >
              <div className="p-6 space-y-5">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <History size={20} className="text-primary dark:text-primary" />
                    <h3 className="text-lg font-black text-surface-900 dark:text-surface-900 tracking-tight">Record Repayment</h3>
                  </div>
                  <button onClick={() => setRepaymentTarget(null)} className="p-1 hover:bg-surface-200 dark:hover:bg-surface-300 rounded-lg transition-all text-surface-500 hover:text-surface-900 dark:hover:text-surface-900 cursor-pointer select-none">
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>

                <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/10 rounded-2xl flex items-center gap-3 border border-blue-100 dark:border-blue-900/35">
                  <AlertCircle size={16} className="text-primary shrink-0" />
                  <p className="text-[10px] font-bold text-slate-650 dark:text-slate-350 leading-normal">Partial payments will update the standing balance automatically.</p>
                </div>

                <form onSubmit={handleRepayment} className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest px-0.5">Amount to record</p>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center pr-3 border-r border-surface-300 dark:border-surface-400/25 pointer-events-none h-6">
                        <span className="text-primary dark:text-primary font-black text-lg sm:text-xl">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        autoFocus
                        value={repaymentAmount}
                        onChange={(e) => setRepaymentAmount(e.target.value)}
                        required
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        pattern="[0-9]*"
                        placeholder="0.00"
                        className="w-full bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-2xl pl-16 pr-4 py-3 text-xl sm:text-2xl font-black text-surface-900 dark:text-surface-900 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all tabular-nums placeholder:text-surface-400 dark:placeholder:text-surface-500 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-row gap-2 pt-1">
                    <button 
                      type="submit"
                      className="flex-1 py-2.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-150 bg-[#2563eb] hover:bg-[#1d4ed8] active:scale-[0.98] text-white shadow-sm shadow-blue-600/10 select-none cursor-pointer"
                    >
                      Validate Payment
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRepaymentTarget(null)}
                      className="w-[90px] shrink-0 py-2.5 px-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-150 border border-rose-300 dark:border-rose-800/85 bg-rose-500/10 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white active:scale-[0.98] select-none cursor-pointer"
                    >
                      Discard
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LoanCard({ loan, settings, onRepay, onSettle, onDelete, isCompact }: any) {
  const isOverdue = new Date(loan.dueDate) < new Date() && !loan.isSettled;

  if (isCompact) {
    return (
      <div className={cn(
        "card-professional p-3 hover:shadow-md transition-all border border-surface-200 dark:border-surface-800/80 bg-white dark:bg-surface-900 flex items-center justify-between gap-3 text-xs shadow-sm rounded-xl",
        loan.isSettled ? "opacity-60" : ""
      )}>
        {/* Left Indicator Sign */}
        <div className="flex items-center gap-2 shrink-0">
          <div className={cn(
            "w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm",
            loan.type === 'LENT' ? "bg-primary" : "bg-danger"
          )}>
            {loan.type === 'LENT' ? <ArrowUpRight size={14} strokeWidth={2.5} /> : <ArrowDownLeft size={14} strokeWidth={2.5} />}
          </div>
        </div>

        {/* Center Details */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-black text-surface-900 dark:text-surface-150 leading-none text-[11px]">
              {loan.personName}
            </span>
            <span className={cn(
              "text-[8px] font-bold tabular-nums leading-none uppercase tracking-wider",
              isOverdue ? "text-danger" : "text-surface-400"
            )}>
              {isOverdue ? "Overdue" : `Due ${new Date(loan.dueDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}`}
            </span>
          </div>
          <p className="text-[10px] text-surface-500 dark:text-surface-450 truncate mt-1 leading-none max-w-[180px]">
            {loan.notes || <span className="opacity-30 italic">No notes context</span>}
          </p>
        </div>

        {/* Right Info and Actions */}
        <div className="flex items-center gap-2.5 shrink-0 text-right">
          <div>
            <p className="text-xs font-black tabular-nums tracking-tight leading-none text-surface-900 dark:text-surface-150">
              {formatCurrency(loan.remainingBalance, settings.currency)}
            </p>
            <div className="flex items-center justify-end gap-1 mt-1 leading-none">
              <span className="text-[8px] font-black text-surface-400 uppercase tracking-widest leading-none">
                {loan.isSettled ? "Settled" : `${loan.progress.toFixed(0)}% Repaid`}
              </span>
            </div>
          </div>

          <div className="h-4 w-px bg-surface-250 dark:bg-surface-800" />

          {/* Quick inline buttons */}
          <div className="flex items-center gap-1">
            <button 
              onClick={onRepay} 
              disabled={loan.isSettled || loan.remainingBalance <= 0}
              className="p-1 px-1.5 text-[9px] font-black uppercase text-primary hover:bg-primary/5 rounded border border-primary/20 disabled:opacity-40 shrink-0 cursor-pointer"
            >
              Pay
            </button>
            <button 
              onClick={onDelete} 
              className="p-1 text-surface-400 hover:text-danger hover:bg-danger/5 rounded transition-all shrink-0 cursor-pointer"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Standard non-compact card (still cleaner and tighter, but card based)
  return (
    <div className={cn(
      "card-professional p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800/80 shadow-sm rounded-xl relative overflow-hidden",
      loan.isSettled ? "opacity-60" : ""
    )}>
      {/* Decorative colored glow on card top */}
      <div className={cn(
        "absolute top-0 left-0 w-2 h-full opacity-80",
        loan.type === 'LENT' ? "bg-primary" : "bg-danger"
      )} />

      <div className="flex items-start justify-between gap-3 mb-3 pl-1.5">
        <div>
          <div className="flex items-center gap-1.5">
            <h4 className="font-black text-surface-900 dark:text-surface-100 text-sm leading-tight">
              {loan.personName}
            </h4>
            {loan.isSettled && (
              <span className="inline-flex px-1.5 py-0.5 bg-success/10 text-success text-[7px] font-black uppercase tracking-wider rounded">
                Settled
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <p className={cn(
              "text-[9px] font-bold uppercase tracking-wider",
              isOverdue ? "text-danger" : "text-surface-400"
            )}>
              Deadline: {new Date(loan.dueDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className={cn(
            "text-base font-black tabular-nums tracking-tight leading-none",
            loan.type === 'LENT' ? "text-primary" : "text-danger"
          )}>
            {formatCurrency(loan.remainingBalance, settings.currency)}
          </p>
          <p className="text-[8px] font-bold text-surface-400 tabular-nums mt-1 leading-none">
            Face: {formatCurrency(loan.totalAmount, settings.currency)}
          </p>
        </div>
      </div>

      <div className="bg-surface-50 dark:bg-surface-950/25 p-2 px-3 rounded-lg border border-surface-100 dark:border-surface-850/40 mb-3 pl-3">
        <p className="text-[10px] text-surface-700 dark:text-surface-300 font-medium leading-relaxed">
          {loan.notes || <span className="opacity-30 italic font-normal">No context notes</span>}
        </p>
      </div>

      {/* Progress Matrix */}
      <div className="space-y-1.5 mb-4 pl-1.5">
        <div className="flex justify-between text-[8px] font-bold text-surface-400 uppercase tracking-widest leading-none">
          <span>{loan.progress.toFixed(0)}% Unpaid Recovered</span>
          <span>{formatCurrency(loan.totalRepaid, settings.currency)} Paid</span>
        </div>
        <div className="h-1.5 bg-surface-200 dark:bg-surface-800 rounded-full overflow-hidden">
          <div 
            style={{ width: `${Math.min(100, loan.progress)}%` }} 
            className={cn("h-full rounded-full transition-all duration-500", loan.type === 'LENT' ? "bg-primary" : "bg-danger")}
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2.5 border-t border-surface-100 dark:border-surface-850/40 pl-1.5">
        <div className="flex items-center gap-1">
          <button 
            onClick={onRepay}
            disabled={loan.isSettled || loan.remainingBalance <= 0}
            className={cn(
              "px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-wider transition-all select-none disabled:opacity-40 cursor-pointer",
              loan.type === 'LENT' ? "bg-primary text-white hover:bg-primary/90" : "bg-danger text-white hover:bg-danger/90"
            )}
          >
            Repayment
          </button>
          {!loan.isSettled && (
            <button 
              onClick={onSettle}
              className="px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-wider text-success hover:bg-success/10 bg-success/5 transition-all cursor-pointer"
            >
              Settle
            </button>
          )}
        </div>

        <button 
          onClick={onDelete} 
          className="p-1 px-2 text-surface-400 hover:text-danger hover:bg-danger/5 rounded transition-all shrink-0 cursor-pointer"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}
