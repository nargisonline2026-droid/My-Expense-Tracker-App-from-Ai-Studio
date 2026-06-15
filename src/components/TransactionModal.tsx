import React, { useState, useEffect, useCallback } from 'react';
import { X, Sparkles, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn, formatCurrency } from '../lib/utils';
import { Transaction } from '../types';
import { getCategorizationSuggestion } from '../services/geminiService';
import { CURRENCY_DATA, getCurrencyInfo } from '../lib/currencies';

interface TransactionModalProps {
  onClose: () => void;
  transaction?: Transaction | null;
  initialData?: any;
}

export function TransactionModal({ onClose, transaction, initialData }: TransactionModalProps) {
  const { categories, settings, addTransaction, updateTransaction, deleteTransaction, setLastUsedCurrency, tags: globalTags, addTag } = useApp();
  
  // Guarantee "Others" is always present in categories for selection
  const categoryOptions = [...categories];
  if (!categoryOptions.find(c => c.name.toLowerCase() === 'others')) {
    categoryOptions.push({
      id: 'others_auto',
      name: 'Others',
      icon: 'MoreHorizontal',
      budget: 0,
      color: '#94a3b8',
      isEssential: false
    });
  }

  const [formData, setFormData] = useState({
    date: transaction?.date || initialData?.date || new Date().toISOString().split('T')[0],
    amount: transaction?.amount || initialData?.amount || '',
    category: transaction?.category || initialData?.category || categoryOptions.find(c => c.name.toLowerCase() === 'others')?.name || categoryOptions[0]?.name || 'Others',
    memberId: transaction?.memberId || settings.members[0]?.id || 'default',
    notes: transaction?.notes || initialData?.merchantName || initialData?.notes || '',
    type: transaction?.type || initialData?.type || 'expense',
    paidById: transaction?.paidById || settings.members[0]?.id || 'default',
    currency: transaction?.currency || settings.lastUsedCurrency || settings.currency || 'USD',
    tags: transaction?.tags || [],
    taxRateId: transaction?.taxRateId || '',
    taxAmount: transaction?.taxAmount || 0,
  });
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestedCategory, setSuggestedCategory] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const getAISuggestion = useCallback(async (notes: string) => {
    const finalNotes = (notes || "").trim() || `${formData.type} transaction`;
    
    setIsSuggesting(true);
    setAiError(null);
    try {
      const suggestion = await getCategorizationSuggestion(finalNotes, categories);
      if (suggestion) {
        const matched = categories.find(c => c.name.toLowerCase() === suggestion.toLowerCase());
        if (matched && matched.name !== formData.category) {
          setSuggestedCategory(matched.name);
        } else {
          setSuggestedCategory(null);
        }
      }
    } catch (error: any) {
      console.error('Failed to get suggestion:', error);
      if (error.message?.includes('quota') || error.message?.includes('429')) {
        setAiError('AI usage limit reached');
      }
      setSuggestedCategory(null);
    } finally {
      setIsSuggesting(false);
    }
  }, [categories, formData.category, formData.type]);

  useEffect(() => {
    const timer = setTimeout(() => {
      getAISuggestion(formData.notes);
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData.notes, getAISuggestion]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...formData,
      amount: Number(formData.amount),
      taxAmount: Number(formData.taxAmount),
    };
    if (transaction) {
      updateTransaction(transaction.id, { ...data, comments: transaction.comments });
    } else {
      addTransaction({ ...data, comments: [] });
    }
    onClose();
  };

  const handleSuggestCategory = async () => {
    const finalNotes = (formData.notes || "").trim() || `${formData.type} transaction`;
    setIsSuggesting(true);
    setAiError(null);
    try {
      const suggestion = await getCategorizationSuggestion(finalNotes, categories);
      if (suggestion) {
        const matched = categories.find(c => c.name.toLowerCase() === suggestion.toLowerCase());
        if (matched) setFormData(s => ({ ...s, category: matched.name }));
      }
    } catch (error: any) {
      console.error("AI Categorization failed:", error);
      if (error.message?.includes('quota') || error.message?.includes('429')) {
        setAiError('AI usage limit reached');
      }
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleAcceptSuggestion = () => {
    if (suggestedCategory) {
      setFormData(prev => ({ ...prev, category: suggestedCategory }));
      setSuggestedCategory(null);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
    >
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 350 }}
        className="bg-surface-100 dark:bg-surface-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col h-auto max-h-[90vh] border border-surface-200/80 dark:border-surface-800"
      >
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto scrollbar-hide relative pb-6">
          <div className="flex items-center justify-between mb-4 sticky top-0 bg-surface-100/95 dark:bg-surface-900/95 backdrop-blur-md z-20 py-1 -mt-2">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white tracking-tight">
                {transaction ? 'Review Entry' : 'Manual Entry'}
              </h2>
              <p className="text-[8px] font-bold text-surface-400 dark:text-surface-500 uppercase tracking-widest mt-0.5">
                Ref: {transaction?.id?.substring(0, 8) || 'DRAFT'} • System Audit
              </p>
            </div>
            <button onClick={onClose} className="p-1 hover:bg-surface-200 dark:hover:bg-surface-800 rounded-xl transition-all text-surface-400 dark:text-surface-500 hover:text-surface-900 dark:hover:text-white">
              <X size={16} strokeWidth={2.5} />
            </button>
          </div>

          <form id="transaction-form" onSubmit={handleSubmit} className="space-y-3 relative z-10">
            {/* Dynamic visual-feedback transaction type pills */}
            <div className="flex p-1 bg-surface-200/80 dark:bg-surface-800/85 rounded-xl w-full border border-surface-300/40 dark:border-surface-700/40">
              {['expense', 'income', 'cash'].map((type) => {
                const isActive = formData.type === type;
                let activeClass = "";
                let hoverClass = "";
                
                if (type === 'expense') {
                  activeClass = "bg-rose-600 text-white shadow-md shadow-rose-600/10 ring-1 ring-rose-500/20";
                  hoverClass = "text-surface-500 dark:text-surface-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/5";
                } else if (type === 'income') {
                  activeClass = "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 ring-1 ring-emerald-500/20";
                  hoverClass = "text-surface-500 dark:text-surface-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/5";
                } else {
                  activeClass = "bg-blue-600 text-white shadow-md shadow-blue-600/10 ring-1 ring-blue-500/20";
                  hoverClass = "text-surface-500 dark:text-surface-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-500/5";
                }

                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: type as any })}
                    className={cn(
                      "flex-1 text-center py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all duration-200 select-none",
                      isActive ? activeClass : hoverClass
                    )}
                  >
                    {type}
                  </button>
                );
              })}
            </div>

            {/* 2-Column Responsive Meta Grid (Currency + Date) - Now placed on top */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest px-0.5">Currency</label>
                <div className="relative">
                  <select 
                    className="w-full appearance-none font-bold bg-surface-150 dark:bg-surface-850 border border-surface-300/40 dark:border-surface-700/60 rounded-xl px-3 py-2 text-xs text-surface-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/5 dark:focus:ring-primary/10"
                    value={formData.currency}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, currency: val });
                      setLastUsedCurrency(val);
                    }}
                  >
                    {Object.values(CURRENCY_DATA)
                      .sort((a, b) => a.code.localeCompare(b.code))
                      .map(c => (
                        <option key={c.code} value={c.code} className="bg-surface-100 dark:bg-surface-900 text-surface-900 dark:text-white">
                          {c.code} ({c.symbol})
                        </option>
                      ))
                    }
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={13} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest px-0.5">Effective Date</label>
                <input 
                  type="date"
                  required
                  className="w-full font-bold bg-surface-150 dark:bg-surface-850 border border-surface-300/40 dark:border-surface-700/60 rounded-xl px-3 py-2 text-xs text-surface-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/5 dark:focus:ring-primary/10"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
            </div>

            {/* Prompt Transaction Value (Highly styled and numeric) */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest px-0.5">Transaction Value</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
                  <span className="text-surface-400 dark:text-surface-500 font-black text-lg sm:text-xl">
                    {getCurrencyInfo(formData.currency).symbol}
                  </span>
                </div>
                <input 
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  pattern="[0-9]*"
                  required
                  placeholder="0.00"
                  className="w-full bg-surface-150 dark:bg-surface-850 border border-surface-300/40 dark:border-surface-700/60 rounded-2xl pl-10 pr-4 py-2.5 text-xl sm:text-2xl font-black text-surface-900 dark:text-white focus:ring-4 focus:ring-primary/5 dark:focus:ring-primary/10 transition-all tabular-nums placeholder:text-surface-300 dark:placeholder:text-surface-750 outline-none"
                  value={formData.amount}
                  onChange={(e) => {
                    const amount = e.target.value;
                    setFormData(prev => ({ ...prev, amount }));
                  }}
                />
              </div>
            </div>

            {/* Category select (Former Sector Allocation) */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest px-0.5">Category</label>
              <div className="relative">
                <select 
                  className="w-full appearance-none font-bold bg-surface-150 dark:bg-surface-850 border border-surface-300/40 dark:border-surface-700/60 rounded-xl px-3 py-2 text-xs text-surface-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/5 dark:focus:ring-primary/10"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  {categoryOptions.map(c => (
                    <option key={c.id} value={c.name} className="bg-surface-100 dark:bg-surface-900 text-surface-900 dark:text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={13} />
              </div>
            </div>

            {/* Memo & Records section */}
            <div className="space-y-1">
              <div className="flex items-center justify-between px-0.5">
                <label className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest">Memo & Records</label>
                <div className="flex items-center gap-1.5">
                  <AnimatePresence>
                    {suggestedCategory && (
                      <motion.button
                        key="suggestion-badge"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        type="button"
                        onClick={handleAcceptSuggestion}
                        className="flex items-center gap-1 bg-blue-600/10 dark:bg-blue-400/[0.05] border border-blue-500/30 hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-lg transition-all active:scale-[0.97] text-[8px] font-black uppercase tracking-wider select-none shrink-0"
                        title="Click to apply suggested category"
                      >
                        <Sparkles size={8} className="text-blue-600 dark:text-blue-400 animate-pulse" />
                        <span>Apply: {suggestedCategory}</span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                  
                  {aiError && <span className="text-[8px] font-black text-danger uppercase animate-pulse">{aiError}</span>}
                  
                  <button 
                    type="button"
                    onClick={handleSuggestCategory}
                    disabled={isSuggesting}
                    className="text-[8px] font-black text-primary flex items-center gap-1 hover:bg-primary/5 px-1 py-0.5 rounded transition-all disabled:opacity-50 uppercase tracking-widest shrink-0"
                  >
                    <Sparkles size={9} strokeWidth={2.5} />
                    {isSuggesting ? 'Thinking...' : 'AI Assist'}
                  </button>
                </div>
              </div>
              <textarea 
                className="w-full font-medium bg-surface-150 dark:bg-surface-850 border border-surface-300/40 dark:border-surface-700/60 rounded-xl px-3 py-2 text-xs text-surface-900 dark:text-white outline-none focus:ring-4 focus:ring-primary/5 dark:focus:ring-primary/10 min-h-[56px] resize-none leading-relaxed"
                placeholder="Operational details for this record..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                maxLength={2000}
              />
            </div>

            {/* Inline Action Buttons directly in form - Color Red and Blue as requested */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button 
                type="submit"
                className="flex-1 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-150 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white shadow-sm shadow-blue-600/10 select-none"
              >
                {transaction ? 'Update Record' : 'Confirm Entry'}
              </button>
              {transaction && (
                <button 
                  type="button"
                  onClick={() => {
                    deleteTransaction(transaction.id);
                    onClose();
                  }}
                  className="w-full sm:w-auto py-3 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-150 border border-rose-300 dark:border-rose-800/80 bg-rose-500/10 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white active:scale-[0.98] select-none"
                >
                  Delete
                </button>
              )}
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
