import React, { useState, useEffect, useCallback } from 'react';
import { X, Sparkles, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn, formatCurrency } from '../lib/utils';
import { Transaction } from '../types';
import { getCategorizationSuggestion, parseTransactionDetails } from '../services/geminiService';
import { CURRENCY_DATA, getCurrencyInfo } from '../lib/currencies';
import { ConfirmModal } from './ConfirmModal';

interface TransactionModalProps {
  onClose: () => void;
  transaction?: Transaction | null;
  initialData?: any;
}

export function TransactionModal({ onClose, transaction, initialData }: TransactionModalProps) {
  const { categories, settings, addTransaction, updateTransaction, deleteTransaction, setLastUsedCurrency, tags: globalTags, addTag, updateSettings, addCategory } = useApp();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Guarantee "Others" is always present in categories for selection
  const categoryOptions = [...categories];
  if (!categoryOptions.find(c => (c.name || '').toLowerCase() === 'others')) {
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
    category: transaction?.category || initialData?.category || categoryOptions.find(c => (c.name || '').toLowerCase() === 'others')?.name || categoryOptions[0]?.name || 'Others',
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
        const matched = categories.find(c => (c.name || '').toLowerCase() === suggestion.toLowerCase());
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
      } else {
        setAiError(error.message || 'AI assist failed');
      }
      setSuggestedCategory(null);
    } finally {
      setIsSuggesting(false);
    }
  }, [categories, formData.category, formData.type]);

  useEffect(() => {
    // AI categorizer temporarily disabled
    // const timer = setTimeout(() => {
    //   getAISuggestion(formData.notes);
    // }, 1000);
    // return () => clearTimeout(timer);
  }, [formData.notes, getAISuggestion]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const categoryName = (formData.category || '').trim();
    if (categoryName) {
      const exists = categories.some(c => (c.name || '').toLowerCase() === categoryName.toLowerCase());
      if (!exists) {
        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        addCategory({
          name: categoryName,
          budget: 0,
          icon: 'Tag',
          color: randomColor,
          isEssential: false
        });
      }
    }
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
    const finalNotes = (formData.notes || "").trim();
    if (!finalNotes) return;
    
    setIsSuggesting(true);
    setAiError(null);
    try {
      const details = await parseTransactionDetails(finalNotes, categories);
      if (details) {
        setFormData(s => ({
          ...s,
          amount: details.amount ? details.amount.toString() : s.amount,
          type: details.type || s.type,
          category: categories.find(c => (c.name || '').toLowerCase() === (details.category || '').toLowerCase())?.name || s.category
        }));
      }
    } catch (error: any) {
      console.error("AI Parsing failed:", error);
      if (error.message?.includes('quota') || error.message?.includes('429')) {
        setAiError('AI usage limit reached');
      } else {
        setAiError(error.message || 'AI assist failed');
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
            {transaction ? 'Update Transaction' : 'Add Transaction'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto scrollbar-hide">
          <form id="transaction-form" onSubmit={handleSubmit} className="space-y-3.5">
            {/* Type Toggle */}
            <div className="flex bg-slate-100 dark:bg-surface-800 p-1 rounded-xl w-full sm:w-72 mx-auto gap-1">
              {['income', 'expense', 'cash'].map((type) => {
                const isActive = formData.type === type;
                let activeColor = "";
                let inactiveColor = "";
                if (isActive) {
                   if (type === 'income') activeColor = "bg-[#10b981] text-white shadow-sm dark:bg-[#10b981]";
                   else if (type === 'expense') activeColor = "bg-rose-500 text-white shadow-sm dark:bg-rose-500";
                   else if (type === 'cash') activeColor = "bg-[#386df6] text-white shadow-sm dark:bg-[#386df6]";
                } else {
                   if (type === 'income') inactiveColor = "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40";
                   else if (type === 'expense') inactiveColor = "bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40";
                   else if (type === 'cash') inactiveColor = "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40";
                }
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: type as any })}
                    className={cn(
                      "flex-1 text-center py-2 rounded-lg text-sm font-medium capitalize transition-all",
                      isActive ? activeColor : inactiveColor
                    )}
                  >
                    {type}
                  </button>
                );
              })}
            </div>

            {/* Category select */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Category</label>
              <div className="relative">
                <input 
                  type="text"
                  list="transaction-categories-list"
                  placeholder="Type or select category"
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  value={formData.category ?? ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
                <datalist id="transaction-categories-list">
                  {categoryOptions.map(c => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Amount Value */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Amount</label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span className="text-slate-500 dark:text-surface-400 font-medium">
                    {getCurrencyInfo(formData.currency).symbol}
                  </span>
                </div>
                <input 
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  pattern="[0-9]*"
                  required
                  placeholder="23.00"
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  value={formData.amount ?? ''}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
            </div>

            {/* Currency + Date */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Date</label>
                <input 
                  type="date"
                  required
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  value={formData.date ?? ''}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Currency</label>
                <div className="relative">
                  <select 
                    className="w-full appearance-none bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    value={formData.currency ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, currency: val });
                      setLastUsedCurrency(val);
                      updateSettings({ currency: val });
                    }}
                  >
                    {Object.values(CURRENCY_DATA)
                      .sort((a, b) => a.code.localeCompare(b.code))
                      .map(c => (
                        <option key={c.code} value={c.code} className="bg-surface-100 dark:bg-surface-900 text-surface-900 dark:text-white">
                          {c.code}
                        </option>
                      ))
                    }
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                </div>
              </div>
            </div>

            {/* Memo & Records section */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Notes</label>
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
                        className="flex items-center gap-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-lg transition-all text-xs font-semibold select-none"
                      >
                        <Sparkles size={10} className="text-blue-600 dark:text-blue-400" />
                        <span>Apply: {suggestedCategory}</span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                  
                  {aiError && <span className="text-[10px] font-semibold text-red-500">{aiError}</span>}
                  
                  {/* AI assist button temporarily disabled */}
                  {/* <button 
                    type="button"
                    onClick={handleSuggestCategory}
                    disabled={isSuggesting}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 px-2 py-0.5 rounded transition-all disabled:opacity-50"
                  >
                    <Sparkles size={12} />
                    {isSuggesting ? 'Thinking...' : 'AI Assist'}
                  </button> */}
                </div>
              </div>
              <textarea 
                className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all min-h-[60px] resize-none"
                value={formData.notes ?? ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                maxLength={2000}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              {transaction && (
                <button 
                  type="button"
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 active:scale-[0.98] transition-all"
                >
                  Delete
                </button>
              )}
              <button 
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 active:scale-[0.98] transition-all"
              >
                {transaction ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? This action cannot be undone."
        onConfirm={() => {
          deleteTransaction(transaction?.id || '');
          onClose();
        }}
        onCancel={() => setIsDeleteModalOpen(false)}
      />
    </motion.div>
  );
}
