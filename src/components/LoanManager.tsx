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
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn } from '../lib/utils';
import { formatCurrency } from '../lib/utils';

export function LoanManager() {
  const { loans, loanRepayments, addLoan, updateLoan, deleteLoan, addLoanRepayment, deleteLoanRepayment, settings } = useApp();
  const [activeTab, setActiveTab] = useState<'LENT' | 'BORROWED'>('LENT');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [repaymentTarget, setRepaymentTarget] = useState<string | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');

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
        progress: (totalRepaid / loan.totalAmount) * 100,
        repayments
      };
    }).filter(l => l.type === activeTab);
  }, [loans, loanRepayments, activeTab]);

  const handleAddLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    addLoan({
      personName: formData.get('personName') as string,
      totalAmount: parseFloat(formData.get('totalAmount') as string),
      type: activeTab,
      date: new Date().toISOString(),
      dueDate: formData.get('dueDate') as string,
      isSettled: false,
      notes: formData.get('notes') as string
    });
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
    <div id="loan-manager-container" className="space-y-4 md:space-y-6 pb-36 sm:pb-40 md:pb-12">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 card-professional p-4 sm:p-6 md:p-8">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">Lending & Borrowing Ledger</span>
          <h2 id="loan-manager-title" className="text-3xl font-black text-surface-900 tracking-tight mt-1.5">Loan Manager</h2>
        </div>
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button 
        id="add-loan-button"
        onClick={() => setIsAddModalOpen(true)}
        className={cn(
          "fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 hover:scale-105 hover:brightness-110",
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

      {/* Tabs */}
      <div id="loan-tabs" className="flex bg-surface-100 p-2 rounded-[28px] border border-surface-200 sticky top-20 z-20 backdrop-blur-md">
        <button
          id="tab-lent"
          onClick={() => setActiveTab('LENT')}
          className={cn(
            "flex-1 flex items-center justify-center gap-3 py-5 rounded-[22px] transition-all duration-500 font-black text-xs uppercase tracking-widest border",
            activeTab === 'LENT' 
              ? "bg-primary text-white shadow-xl shadow-primary/20 border-primary" 
              : "bg-primary/5 text-primary border-primary/10 hover:bg-primary/10"
          )}
        >
          <ArrowUpRight size={18} className={cn(activeTab === 'LENT' ? "text-white" : "text-primary")} />
          Receivables (Lent)
          <span className={cn("px-2 py-0.5 rounded-full text-[10px]", activeTab === 'LENT' ? "bg-white/20 text-white" : "bg-primary/20 text-primary")}>
            {loans.filter(l => l.type === 'LENT' && !l.isSettled).length}
          </span>
        </button>
        <button
          id="tab-borrowed"
          onClick={() => setActiveTab('BORROWED')}
          className={cn(
            "flex-1 flex items-center justify-center gap-3 py-5 rounded-[22px] transition-all duration-500 font-black text-xs uppercase tracking-widest border",
            activeTab === 'BORROWED' 
              ? "bg-danger text-white shadow-xl shadow-danger/20 border-danger" 
              : "bg-danger/5 text-danger border-danger/10 hover:bg-danger/10"
          )}
        >
          <ArrowDownLeft size={18} className={cn(activeTab === 'BORROWED' ? "text-white" : "text-danger")} />
          Payables (Borrowed)
          <span className={cn("px-2 py-0.5 rounded-full text-[10px]", activeTab === 'BORROWED' ? "bg-white/20 text-white" : "bg-danger/20 text-danger")}>
            {loans.filter(l => l.type === 'BORROWED' && !l.isSettled).length}
          </span>
        </button>
      </div>

      {/* Loan Grid */}
      <div id="loan-grid" className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 pb-12">
        <AnimatePresence mode="popLayout">
          {processedLoans.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="col-span-full py-20 flex flex-col items-center justify-center text-center space-y-4 bg-surface-50 rounded-[40px] border-2 border-dashed border-surface-200"
            >
              <div className="w-20 h-20 bg-surface-100 rounded-full flex items-center justify-center text-surface-300">
                <Clock size={40} />
              </div>
              <div>
                <p className="text-xl font-black text-surface-900 capitalize">Zero Active Commitments</p>
                <p className="text-sm text-surface-400 font-medium max-w-xs">{activeTab === 'LENT' ? "You haven't recorded any loans given to others yet." : "You're currently debt-free. All payables cleared."}</p>
              </div>
            </motion.div>
          ) : (
            processedLoans.map((loan) => (
              <motion.div
                key={loan.id}
                id={`loan-card-${loan.id}`}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={cn(
                  "group relative overflow-hidden bg-surface-100 rounded-[40px] border border-surface-300 shadow-sm hover:shadow-2xl transition-all duration-500",
                  loan.isSettled && "opacity-60 bg-surface-100/50 grayscale-[50%]"
                )}
              >
                {/* Visual Accent */}
                <div className={cn(
                  "absolute top-0 right-0 w-32 h-32 blur-3xl opacity-10 rounded-full -mr-16 -mt-16",
                  activeTab === 'LENT' ? "bg-primary" : "bg-danger"
                )} />

                <div className="p-8 space-y-8">
                  {/* Card Header */}
                  <div className="flex justify-between items-start">
                    <div className="space-y-2 flex-1 flex flex-col items-center">
                      <div className="flex flex-col items-center">
                        <span className={cn(
                          "text-[9px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded-full mb-1",
                          activeTab === 'LENT' ? "bg-primary/10 text-primary" : "bg-danger/10 text-danger"
                        )}>
                          {activeTab === 'LENT' ? 'Receivables From' : 'From Payables'}
                        </span>
                        <div className="flex items-center gap-2">
                          <h3 className="text-2xl font-black text-surface-900 tracking-tight leading-tight">{loan.personName}</h3>
                          {loan.isSettled && <CheckCircle2 size={18} className="text-success" />}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 justify-center">
                        <Calendar size={14} className="text-surface-400" />
                        <p className={cn(
                          "text-[10px] font-black uppercase tracking-widest",
                          new Date(loan.dueDate) < new Date() && !loan.isSettled ? "text-danger" : "text-surface-400"
                        )}>
                          Deadline: {new Date(loan.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {/* TODO: AI Polite Reminder Generator */}
                      <button className="w-12 h-12 rounded-2xl bg-surface-50 border border-surface-200 flex items-center justify-center text-surface-400 hover:text-primary hover:border-primary/30 transition-all">
                        <MessageSquare size={20} />
                      </button>
                      <button 
                        onClick={() => deleteLoan(loan.id)}
                        className="w-12 h-12 rounded-2xl bg-surface-50 border border-surface-200 flex items-center justify-center text-surface-400 hover:text-danger hover:border-danger/30 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Financial Pulse */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-6 bg-surface-50 rounded-[32px] border border-surface-100">
                      <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest mb-1">Face Value</p>
                      <p className="text-xl font-black text-surface-900 tabular-nums">
                        {formatCurrency(loan.totalAmount, settings.currency)}
                      </p>
                    </div>
                    <div className={cn(
                      "p-6 rounded-[32px] border",
                      activeTab === 'LENT' ? "bg-primary/5 border-primary/10" : "bg-danger/5 border-danger/10"
                    )}>
                      <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest mb-1">Standing Balance</p>
                      <p className={cn(
                        "text-xl font-black tabular-nums",
                        activeTab === 'LENT' ? "text-primary" : "text-danger"
                      )}>
                        {formatCurrency(loan.remainingBalance, settings.currency)}
                      </p>
                    </div>
                  </div>

                  {/* Progress Matrix */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Settlement Index</p>
                        <span className="text-xs font-black text-surface-900">{loan.progress.toFixed(1)}% Recovered</span>
                      </div>
                      <span className="text-[10px] font-black text-surface-400 uppercase tracking-widest">
                        {formatCurrency(loan.totalRepaid, settings.currency)} Repaid
                      </span>
                    </div>
                    <div className="h-3 bg-surface-100 rounded-full overflow-hidden border border-surface-200 p-0.5">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${loan.progress}%` }}
                        className={cn(
                          "h-full rounded-full transition-all duration-1000 shadow-sm",
                          activeTab === 'LENT' ? "bg-primary" : "bg-danger"
                        )}
                      />
                    </div>
                  </div>

                  {/* Action Terminal */}
                  <div className="flex gap-4 pt-4">
                    <button 
                      onClick={() => setRepaymentTarget(loan.id)}
                      disabled={loan.isSettled || loan.remainingBalance <= 0}
                      className={cn(
                        "flex-1 py-4 px-6 rounded-[24px] font-black text-xs uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2",
                        activeTab === 'LENT' 
                          ? "bg-primary text-white shadow-primary/20 hover:shadow-primary/30" 
                          : "bg-danger text-white shadow-danger/20 hover:shadow-danger/30",
                        (loan.isSettled || loan.remainingBalance <= 0) && "opacity-50 cursor-not-allowed shadow-none"
                      )}
                    >
                      <CreditCard size={16} />
                      Repayment
                    </button>
                     {!loan.isSettled && (
                      <button 
                        onClick={() => updateLoan(loan.id, { isSettled: true })}
                        className="p-4 px-6 rounded-[24px] bg-surface-200 border-2 border-surface-300 text-surface-900 font-black text-xs uppercase tracking-widest hover:border-success/30 hover:text-success transition-all shadow-sm"
                      >
                        Settle All
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Add Loan Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-surface-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-surface-100 w-full max-w-lg rounded-[48px] overflow-hidden shadow-2xl relative border border-surface-300"
            >
              <div className="p-10 space-y-8">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg",
                      activeTab === 'LENT' ? "bg-primary shadow-primary/20" : "bg-danger shadow-danger/20"
                    )}>
                      {activeTab === 'LENT' ? <ArrowUpRight size={24} /> : <ArrowDownLeft size={24} />}
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-surface-900 tracking-tight">New Loan Entry</h3>
                      <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest">{activeTab === 'LENT' ? 'You are lending money' : 'You are borrowing money'}</p>
                    </div>
                  </div>
                  <button onClick={() => setIsAddModalOpen(false)} className="w-10 h-10 rounded-full hover:bg-surface-100 flex items-center justify-center transition-colors">
                    <X size={20} className="text-surface-400" />
                  </button>
                </div>

                <form onSubmit={handleAddLoan} className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Person / Entity Name</label>
                        <input 
                          name="personName"
                          required
                          placeholder="Who's involved?"
                          className="input-standard w-full !rounded-2xl !py-4"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Principal Amount</label>
                        <input 
                          name="totalAmount"
                          required
                          type="number"
                          placeholder="0.00"
                          className="input-standard w-full !rounded-2xl !py-4"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Commitment Due Date</label>
                            <input 
                                name="dueDate"
                                required
                                type="date"
                                className="input-standard w-full !rounded-2xl !py-4"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest px-1">Notes</label>
                        <textarea 
                          name="notes"
                          placeholder="Context or details..."
                          rows={2}
                          className="input-standard w-full !rounded-2xl !py-4 resize-none"
                        />
                    </div>
                  </div>

                  <button type="submit" className="btn-primary w-full py-5 rounded-[24px]">
                    Confirm Loan Entry
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Repayment Modal */}
      <AnimatePresence>
        {repaymentTarget && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRepaymentTarget(null)}
              className="absolute inset-0 bg-surface-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-surface-100 w-full max-w-sm rounded-[40px] overflow-hidden shadow-2xl relative border border-surface-300"
            >
              <div className="p-8 space-y-6">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <History size={20} className="text-primary" />
                    <h3 className="text-xl font-black text-surface-900 tracking-tight">Repayment</h3>
                  </div>
                  <button onClick={() => setRepaymentTarget(null)} className="text-surface-400 hover:text-surface-600">
                    <X size={18} />
                  </button>
                </div>

                <div className="p-4 bg-surface-50 rounded-2xl flex items-center gap-3 border border-surface-100">
                  <AlertCircle size={16} className="text-primary" />
                  <p className="text-[10px] font-medium text-surface-600 italic">Partial payments will update the standing balance automatically.</p>
                </div>

                <form onSubmit={handleRepayment} className="space-y-6">
                  <div className="space-y-2 text-center">
                    <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] mb-4">Amount to record</p>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 flex items-center pl-4 text-surface-300 font-black text-xl">
                        {settings.currency}
                      </div>
                      <input 
                        autoFocus
                        value={repaymentAmount}
                        onChange={(e) => setRepaymentAmount(e.target.value)}
                        required
                        type="number"
                        placeholder="0.00"
                        className="w-full bg-surface-200 border-b-4 border-surface-300 focus:border-primary outline-none py-6 px-16 text-4xl font-black text-center text-surface-900 transition-all placeholder:text-surface-300"
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-primary w-full py-4 rounded-[20px]">
                    Validate Payment
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
