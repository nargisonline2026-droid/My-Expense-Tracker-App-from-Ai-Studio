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
  ChevronDown,
  ArrowLeft,
  FileText,
  ArrowDown,
  ArrowUp,
  UserPlus,
  PlusCircle,
  ChevronRight,
  Grid,
  LayoutList,
  Bell,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn, formatCurrency, getCurrencySymbol } from '../lib/utils';
import { ConfirmModal } from './ConfirmModal';

export function LoanManager() {
  const { loans, loanRepayments, addLoan, updateLoan, deleteLoan, addLoanRepayment, deleteLoanRepayment, settings } = useApp();
  const [activeTab, setActiveTab] = useState<'LENT' | 'BORROWED'>('LENT');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loanType, setLoanType] = useState<'LENT' | 'BORROWED'>('LENT');
  const [repaymentTarget, setRepaymentTarget] = useState<string | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');
  const [editingLoanId, setEditingLoanId] = useState<string | null>(null);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [loanToDelete, setLoanToDelete] = useState<string | null>(null);
  
  // High density layout & search filters (aligns with compact design request)
  const [searchTerm, setSearchTerm] = useState('');
  const [isCompactView, setIsCompactView] = useState(true);

  // Input states for form drafting (to auto-fill from calculator)
  const [formPersonName, setFormPersonName] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formIsSettled, setFormIsSettled] = useState(false);
  const [formReminder, setFormReminder] = useState(true);

  const summaryTotals = useMemo(() => {
    let lentTotal = 0;
    let borrowedTotal = 0;
    
    loans.forEach(loan => {
      if (!loan.isSettled) {
        const repayments = loanRepayments.filter(r => r.loanId === loan.id);
        const totalRepaid = repayments.reduce((sum, r) => sum + r.amount, 0);
        const remainingBalance = loan.totalAmount - totalRepaid;
        if (loan.type === 'LENT') {
          lentTotal += remainingBalance;
        } else {
          borrowedTotal += remainingBalance;
        }
      }
    });

    return { LENT: lentTotal, BORROWED: borrowedTotal };
  }, [loans, loanRepayments]);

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
      const matchesSearch = (l.personName || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                            (l.notes || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [loans, loanRepayments, activeTab, searchTerm]);

  const handleAddLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const baseAmount = parseFloat(formAmount);

    if (editingLoanId) {
      const repayments = loanRepayments.filter(r => r.loanId === editingLoanId);
      const totalRepaid = repayments.reduce((sum, r) => sum + r.amount, 0);
      const newTotalAmount = baseAmount + totalRepaid;
      
      const payload = {
        personName: formPersonName,
        totalAmount: newTotalAmount,
        type: loanType,
        dueDate: formDueDate,
        notes: formNotes,
        isSettled: formIsSettled
      };
      updateLoan(editingLoanId, payload);
    } else {
      const payload = {
        personName: formPersonName,
        totalAmount: baseAmount,
        type: loanType,
        dueDate: formDueDate,
        notes: formNotes,
        isSettled: formIsSettled
      };
      addLoan({ ...payload, date: new Date().toISOString() });
    }
    
    setActiveTab(loanType);
    setIsAddModalOpen(false);
    setEditingLoanId(null);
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
    <div id="loan-manager-container" className="w-full max-w-7xl mx-auto space-y-4 pb-24 md:pb-8 relative">

      {/* Screen-specific FAB at standard positions */}
      <button 
        id="add-loan-button"
        onClick={() => { 
          setFormPersonName('');
          setFormDueDate('');
          setFormAmount('');
          setFormNotes('');
          setFormIsSettled(false);
          setEditingLoanId(null);
          setLoanType(activeTab);
          setIsAddModalOpen(true); 
        }}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 hover:scale-105 hover:brightness-110 cursor-pointer border border-white/20 select-none bg-[#087b50] text-white"
        style={{
          boxShadow: `0 10px 25px -4px rgba(8, 123, 80, 0.4)`
        }}
        title="Add Loan Record"
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>

      {/* Receivable / Payable Summary Cards */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 px-4 pt-6 sm:px-6 max-w-2xl mx-auto w-full">
        <div 
          onClick={() => setActiveTab('LENT')}
          className={cn(
            "rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border border-transparent cursor-pointer flex flex-col justify-between transition-all bg-[#087b50]",
            activeTab === 'LENT' ? "ring-2 ring-emerald-500/50 scale-[1.02]" : "opacity-90 hover:opacity-100"
          )}
        >
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 mb-2 sm:mb-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
              <ArrowUpRight size={14} className="sm:w-4 sm:h-4" strokeWidth={3} />
            </div>
            <p className="text-white font-bold text-base text-right">Receivable</p>
          </div>
          <h3 className="text-base font-bold text-white tracking-tight text-right break-all mt-1 sm:mt-2">
            {formatCurrency(summaryTotals.LENT, settings.currency)}
          </h3>
          <p className="text-[10px] sm:text-xs font-medium text-emerald-100 mt-0.5 sm:mt-2 text-right">
            {loans.filter(l => l.type === 'LENT' && !l.isSettled).length} Records
          </p>
        </div>

        <div 
          onClick={() => setActiveTab('BORROWED')}
          className={cn(
            "rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border border-transparent cursor-pointer flex flex-col justify-between transition-all bg-[#ff4d79]",
            activeTab === 'BORROWED' ? "ring-2 ring-rose-500/50 scale-[1.02]" : "opacity-90 hover:opacity-100"
          )}
        >
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 mb-2 sm:mb-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
              <ArrowDownLeft size={14} className="sm:w-4 sm:h-4" strokeWidth={3} />
            </div>
            <p className="text-white font-bold text-base text-right">Payable</p>
          </div>
          <h3 className="text-base font-bold text-white tracking-tight text-right break-all mt-1 sm:mt-2">
            {formatCurrency(summaryTotals.BORROWED, settings.currency)}
          </h3>
          <p className="text-[10px] sm:text-xs font-medium text-rose-100 mt-0.5 sm:mt-2 text-right">
            {loans.filter(l => l.type === 'BORROWED' && !l.isSettled).length} Records
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3 px-1">
        {/* Search Input styled with centered text and simple label */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 group">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none" />
            <input 
              type="text"
              placeholder="Search by name or note..."
              className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-surface-800 border border-slate-300 dark:border-slate-600 rounded-[16px] text-[13px] font-medium text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder-slate-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
               <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="21" y2="14"/><line x1="4" x2="20" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="1" x2="1" y1="14" y2="14"/><line x1="9" x2="9" y1="8" y2="8"/><line x1="17" x2="17" y1="16" y2="16"/></svg>
            </button>
          </div>
        </div>

        {/* View Density Toggle Button */}
        <button 
          onClick={() => setIsCompactView(!isCompactView)}
          className="w-full flex items-center justify-between px-5 py-3.5 rounded-[16px] bg-[#1a1c29] text-white transition-all select-none active:scale-95 shadow-sm cursor-pointer border border-slate-800"
        >
          <div className="flex items-center gap-3">
             <LayoutList size={18} strokeWidth={2} className="text-white" />
             <div className="text-left">
               <p className="text-[13px] font-bold text-white">List View</p>
               <p className="text-[10px] text-slate-400">View all loans in list</p>
             </div>
          </div>
          <ChevronRight size={18} className="text-slate-400" />
        </button>
      </div>

      {/* Main Loan List Block */}
      <div className="px-1 pt-2">
        <div className="flex items-center justify-between mb-3">
           <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Loans</h3>
           <button className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 transition-colors">View All</button>
        </div>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                {processedLoans.map((loan) => {
                  const isOverdue = new Date(loan.dueDate) < new Date() && !loan.isSettled;
                  return (
                    <tr 
                      key={loan.id}
                      onClick={() => {
                        setFormPersonName(loan.personName);
                        setFormAmount((loan.remainingBalance || 0).toString());
                        setFormDueDate(loan.dueDate);
                        setFormNotes(loan.notes || '');
                        setFormIsSettled(loan.isSettled);
                        setLoanType(loan.type);
                        setEditingLoanId(loan.id);
                        setIsAddModalOpen(true);
                      }}
                      className={cn(
                        "hover:brightness-95 dark:hover:brightness-110 group transition-all cursor-pointer",
                        loan.type === 'LENT' ? "bg-emerald-50 dark:bg-emerald-900/30" : "bg-rose-50 dark:bg-rose-900/30",
                        loan.isSettled && "opacity-60",
                        "border-b border-slate-300 dark:border-slate-700"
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
                            loan.type === 'LENT' ? "bg-[#087b50]" : "bg-[#931539]"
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
                              className={cn("h-full rounded-full", loan.type === 'LENT' ? "bg-[#087b50]" : "bg-[#931539]")}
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
                          loan.isSettled ? "text-success" : loan.type === 'LENT' ? "text-[#087b50] dark:text-[#20c997]" : "text-[#931539] dark:text-[#ff4d79]"
                        )}>
                          {formatCurrency(loan.remainingBalance, settings.currency)}
                        </span>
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
              onEdit={() => {
                setFormPersonName(loan.personName);
                setFormAmount((loan.remainingBalance || 0).toString());
                setFormDueDate(loan.dueDate);
                setFormNotes(loan.notes || '');
                setFormIsSettled(loan.isSettled);
                setLoanType(loan.type);
                setEditingLoanId(loan.id);
                setIsAddModalOpen(true);
              }}
              onRepay={() => { setRepaymentTarget(loan.id); setRepaymentAmount(loan.remainingBalance ? loan.remainingBalance.toString() : ''); }}
              onSettle={() => updateLoan(loan.id, { isSettled: true })}
              onDelete={() => {
                setLoanToDelete(loan.id);
                setIsDeleteModalOpen(true);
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
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white dark:bg-surface-900 w-full max-w-[400px] rounded-3xl shadow-2xl overflow-hidden flex flex-col h-auto max-h-[95vh]"
            >
              <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-surface-800">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingLoanId ? "Update Entry" : loanType === 'LENT' ? "Receivable Entry" : "Payable Entry"}
                </h2>
                <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto scrollbar-hide">
                <form id="loan-form" onSubmit={handleAddLoan} className="space-y-3.5">
                  {/* Type Toggle */}
                  <div className="flex bg-slate-100 dark:bg-surface-800 p-1 rounded-xl w-full sm:w-72 mx-auto gap-1">
                    <button
                      type="button"
                      onClick={() => setLoanType('LENT')}
                      className={cn(
                        "flex-1 text-center py-2 rounded-lg text-sm font-medium transition-all",
                        loanType === 'LENT' ? "bg-[#10b981] text-white shadow-sm dark:bg-[#10b981]" : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                      )}
                    >
                      Receivable
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoanType('BORROWED')}
                      className={cn(
                        "flex-1 text-center py-2 rounded-lg text-sm font-medium transition-all",
                        loanType === 'BORROWED' ? "bg-rose-500 text-white shadow-sm dark:bg-rose-500" : "bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40"
                      )}
                    >
                      Payable
                    </button>
                  </div>

                  {/* Person Name */}
                  <div className="space-y-1.5 mt-4">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Person Name</label>
                    <input
                      type="text"
                      required
                      value={formPersonName}
                      onChange={e => setFormPersonName(e.target.value)}
                      placeholder="Person or Company name"
                      className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>

                  {/* Amount Value */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Amount</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                        <span className="text-slate-500 dark:text-surface-400 font-medium">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        pattern="[0-9]*"
                        required
                        placeholder="0.00"
                        className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all tabular-nums"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Note Field */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Purpose / Note (Optional)</label>
                    <input 
                      type="text"
                      value={formNotes}
                      onChange={e => setFormNotes(e.target.value)}
                      placeholder={loanType === 'LENT' ? "Why are they owing you?" : "Why are you paying?"}
                      className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>

                  {/* Date & Reminder */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Due Date</label>
                      <input 
                        type="date"
                        required
                        className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        value={formDueDate}
                        onChange={(e) => setFormDueDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Reminder</label>
                      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl h-[42px]">
                         <span className="text-sm text-slate-700 dark:text-surface-300">Alert me</span>
                         {/* Custom Toggle Switch */}
                         <button
                             type="button"
                             onClick={() => setFormReminder(!formReminder)}
                            className={cn(
                               "w-8 h-5 rounded-full transition-colors relative shrink-0",
                               formReminder ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-600"
                            )}
                         >
                            <div className={cn(
                               "w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all shadow-sm",
                               formReminder ? "left-3.5" : "left-0.5"
                            )} />
                         </button>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className={cn(
                      "w-full text-white font-medium py-2.5 rounded-xl transition-colors shadow-sm active:scale-[0.98] flex items-center justify-center gap-2",
                      loanType === 'LENT' ? "bg-[#087b50] hover:bg-[#087b50]/90" : "bg-[#ff4d79] hover:bg-[#ff4d79]/90"
                    )}
                    >
                      {editingLoanId ? 'Update Entry' : loanType === 'LENT' ? 'Receivable Entry' : 'Payable Entry'}
                    </button>
                    {editingLoanId && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoanToDelete(editingLoanId);
                          setIsDeleteModalOpen(true);
                        }}
                        className="w-full mt-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 font-medium py-2.5 rounded-xl transition-colors active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        <Trash2 size={18} />
                        Delete Entry
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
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
                    <h3 className="text-lg font-black text-surface-900 dark:text-surface-900 tracking-tight">Repayment</h3>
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
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Amount</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                        <span className="text-slate-500 dark:text-surface-400 font-bold text-sm">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        autoFocus
                        required
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        placeholder="0.00"
                        className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all tabular-nums"
                        value={repaymentAmount}
                        onChange={(e) => setRepaymentAmount(e.target.value)}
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
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Loan Entry"
        message="Are you sure you want to delete this loan entry? This action cannot be undone."
        onConfirm={() => {
          if (loanToDelete) {
            deleteLoan(loanToDelete);
            setIsAddModalOpen(false);
            setEditingLoanId(null);
          }
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setLoanToDelete(null);
        }}
      />
    </div>
  );
}

function LoanCard({ loan, settings, onRepay, onSettle, onDelete, onEdit, isCompact }: any) {
  const isOverdue = new Date(loan.dueDate) < new Date() && !loan.isSettled;
  const iconColor = loan.type === 'LENT' ? '#10b981' : '#f43f5e';
  const IconComponent = loan.type === 'LENT' ? ArrowUpRight : ArrowDownLeft;

  if (isCompact) {
    return (
      <div 
        onClick={onEdit}
        className={cn(
          "group p-3 sm:p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex items-start justify-between gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden",
          loan.isSettled && "opacity-60"
        )}
      >
        {/* Left: Indicator Category Icon */}
        <div 
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm mt-1" 
          style={{ backgroundColor: `${iconColor}20`, color: iconColor }}
        >
          <IconComponent size={20} strokeWidth={2.5} />
        </div>

        {/* Center: Info & Progress */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 dark:text-white text-[15px] tracking-tight leading-tight flex items-center gap-1.5 flex-wrap">
            {loan.personName}
            {loan.isSettled && (
              <span className="inline-flex px-1.5 py-0.2 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 text-[8px] font-black uppercase rounded tracking-wider leading-none">
                Settled
              </span>
            )}
            {isOverdue && (
              <span className="inline-flex px-1.5 py-0.2 bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 text-[8px] font-black uppercase rounded tracking-wider leading-none">
                Overdue
              </span>
            )}
          </h3>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
            {loan.notes || <span className="opacity-30 italic">No notes</span>}
          </p>
          <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-1 mb-2">
            {formatCurrency(loan.totalRepaid, settings.currency)} of {formatCurrency(loan.totalAmount, settings.currency)}
          </p>
          <div className="h-[3px] bg-slate-100 dark:bg-surface-800 rounded-full overflow-hidden w-full max-w-[160px]">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(loan.progress, 100)}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full transition-all duration-300"
              style={{ backgroundColor: iconColor }}
            />
          </div>
        </div>

        {/* Right Side: Remaining Balance & Actions */}
        <div className="flex flex-col items-end text-right shrink-0 relative">
          <p className="text-[13px] font-bold tabular-nums" style={{ color: iconColor }}>
            {formatCurrency(loan.remainingBalance, settings.currency)}
          </p>
          <p className="text-[10px] font-medium text-slate-400">
            {loan.type === 'LENT' ? 'Receivable' : 'Payable'}
          </p>
          <p className="text-[9px] text-slate-450 dark:text-slate-500 mt-1.5 tabular-nums">
            Due {new Date(loan.dueDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
          </p>
          
          {!loan.isSettled && loan.remainingBalance > 0 && (
            <button 
              onClick={(e) => { e.stopPropagation(); onRepay(); }} 
              className="mt-2.5 px-2 py-1 text-[9px] font-black uppercase rounded border transition-colors cursor-pointer"
              style={{ borderColor: `${iconColor}30`, color: iconColor }}
            >
              Repay
            </button>
          )}
        </div>
      </div>
    );
  }

  // Standard non-compact card (bigger version matching style of budgets)
  return (
    <div 
      onClick={onEdit}
      className={cn(
        "group p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex flex-col gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden",
        loan.isSettled && "opacity-60"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left: Indicator Category Icon */}
        <div 
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm" 
          style={{ backgroundColor: `${iconColor}20`, color: iconColor }}
        >
          <IconComponent size={20} strokeWidth={2.5} />
        </div>

        {/* Center: Info & Progress */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 dark:text-white text-[15px] tracking-tight leading-tight flex items-center gap-1.5 flex-wrap">
            {loan.personName}
            {loan.isSettled && (
              <span className="inline-flex px-1.5 py-0.2 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 text-[8px] font-black uppercase rounded tracking-wider leading-none">
                Settled
              </span>
            )}
            {isOverdue && (
              <span className="inline-flex px-1.5 py-0.2 bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 text-[8px] font-black uppercase rounded tracking-wider leading-none">
                Overdue
              </span>
            )}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {loan.notes || <span className="opacity-30 italic">No notes context</span>}
          </p>
          <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-2 mb-2">
            {formatCurrency(loan.totalRepaid, settings.currency)} of {formatCurrency(loan.totalAmount, settings.currency)} Repaid
          </p>
          <div className="h-[4px] bg-slate-100 dark:bg-surface-800 rounded-full overflow-hidden w-full max-w-[240px]">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(loan.progress, 100)}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full transition-all duration-300"
              style={{ backgroundColor: iconColor }}
            />
          </div>
        </div>

        {/* Right Side: Remaining */}
        <div className="flex flex-col items-end text-right shrink-0 relative">
          <p className="text-[14px] font-bold tabular-nums" style={{ color: iconColor }}>
            {formatCurrency(loan.remainingBalance, settings.currency)}
          </p>
          <p className="text-[10px] font-medium text-slate-400">
            {loan.type === 'LENT' ? 'Receivable' : 'Payable'}
          </p>
          <p className="text-[10px] text-slate-450 dark:text-slate-500 mt-2 tabular-nums">
            Due {new Date(loan.dueDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Standard bottom buttons bar */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-surface-800">
        <span className="text-[9px] font-mono text-slate-450 dark:text-slate-500">
          Created {new Date(loan.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
        </span>
        <div className="flex items-center gap-2">
          {!loan.isSettled && loan.remainingBalance > 0 && (
            <button 
              onClick={(e) => { e.stopPropagation(); onRepay(); }}
              className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-white transition-all cursor-pointer shadow-sm"
              style={{ backgroundColor: iconColor }}
            >
              Repayment
            </button>
          )}
          {!loan.isSettled && (
            <button 
              onClick={(e) => { e.stopPropagation(); onSettle(); }}
              className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all cursor-pointer"
            >
              Settle
            </button>
          )}
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
