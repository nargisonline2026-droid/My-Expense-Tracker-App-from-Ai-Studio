import React, { useState, useEffect, useCallback } from 'react';
import { X, Plus, Sparkles, Tag as TagIcon, ChevronDown, Percent } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import { cn, formatCurrency } from '../lib/utils';
import { Transaction } from '../types';
import { getCategorizationSuggestion } from '../services/geminiService';

const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
];

interface TransactionModalProps {
  onClose: () => void;
  transaction?: Transaction | null;
  initialData?: any;
}

export function TransactionModal({ onClose, transaction, initialData }: TransactionModalProps) {
  const { categories, settings, addTransaction, updateTransaction, setLastUsedCurrency, tags: globalTags, addTag } = useApp();
  const [formData, setFormData] = useState({
    date: transaction?.date || initialData?.date || new Date().toISOString().split('T')[0],
    amount: transaction?.amount || initialData?.amount || '',
    category: transaction?.category || initialData?.category || categories[0]?.name || 'Uncategorized',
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
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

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

  const handleAddTag = (tag: string) => {
    const normalized = tag.trim().toLowerCase();
    if (normalized && !formData.tags.includes(normalized)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, normalized] }));
      addTag(normalized);
    }
    setTagInput('');
    setShowTagSuggestions(false);
  };

  const handleRemoveTag = (tag: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  };

  const filteredTagSuggestions = (globalTags || []).filter(
    t => t.includes(tagInput.toLowerCase()) && !formData.tags.includes(t)
  );

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
    >
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
        className="bg-surface-100 rounded-t-[32px] sm:rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col h-[92vh] sm:h-auto sm:max-h-[92vh] border-t sm:border border-surface-200"
      >
        <div className="w-12 h-1.5 bg-surface-300 rounded-full mx-auto mt-4 sm:hidden shrink-0" />
        
        <div className="flex-1 p-6 sm:p-10 overflow-y-auto scrollbar-hide relative pb-32 sm:pb-10">
          <div className="flex items-center justify-between mb-8 sticky top-0 bg-surface-100/90 backdrop-blur-md z-20 py-2 -mt-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-surface-900 tracking-tight">
                {transaction ? 'Review Entry' : 'Manual Entry'}
              </h2>
              <p className="text-[9px] font-bold text-surface-400 uppercase tracking-widest mt-1">
                Ref: {transaction?.id?.substring(0, 8) || 'DRAFT'} • System Audit
              </p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-surface-200 rounded-xl transition-all text-surface-400">
              <X size={20} />
            </button>
          </div>

          <form id="transaction-form" onSubmit={handleSubmit} className="space-y-6 relative z-10">
            <div className="flex p-1.5 bg-surface-200 rounded-2xl w-fit border border-surface-300">
              {['expense', 'income'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFormData({ ...formData, type: type as any })}
                  className={cn(
                    "px-8 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                    formData.type === type 
                      ? "bg-surface-100 text-surface-900 shadow-md ring-1 ring-black/5" 
                      : "text-surface-500 hover:text-surface-900"
                  )}
                >
                  {type}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Currency</label>
                <div className="relative">
                  <select 
                    className="input-standard appearance-none pr-10 font-bold"
                    value={formData.currency}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, currency: val });
                      setLastUsedCurrency(val);
                    }}
                  >
                    {CURRENCIES.map(c => <option key={c.code} value={c.code} className="bg-surface-100 text-surface-900">{c.code} - {c.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={14} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Effective Date</label>
                <input 
                  type="date"
                  required
                  className="input-standard font-bold"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Transaction Value</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                    <span className="text-surface-400 font-black text-xl">
                      {CURRENCIES.find(c => c.code === formData.currency)?.symbol || '$'}
                    </span>
                  </div>
                  <input 
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    className="w-full bg-surface-200 border border-surface-300 rounded-2xl pl-12 pr-6 py-4 text-3xl font-black text-surface-900 focus:ring-4 focus:ring-primary/5 transition-all tabular-nums placeholder:text-surface-300 outline-none"
                    value={formData.amount}
                    onChange={(e) => {
                      const amount = e.target.value;
                      setFormData(prev => {
                        const nextData = { ...prev, amount };
                        const rateObj = settings.taxRates?.find(r => r.id === prev.taxRateId);
                        if (rateObj) {
                          nextData.taxAmount = Number((Number(amount) * (rateObj.rate / 100)).toFixed(2));
                        }
                        return nextData;
                      });
                    }}
                  />
                </div>

                <div className="space-y-2 pb-2">
                  <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1 flex items-center justify-between">
                    Tax Configuration
                    {formData.taxRateId && (
                      <span className="text-primary font-black">
                        +{formatCurrency(formData.taxAmount, formData.currency)}
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <select 
                      className="input-standard appearance-none pr-10 font-bold"
                      value={formData.taxRateId}
                      onChange={(e) => {
                        const rateId = e.target.value;
                        const rateObj = settings.taxRates?.find(r => r.id === rateId);
                        setFormData(prev => ({ 
                          ...prev, 
                          taxRateId: rateId,
                          taxAmount: rateObj ? Number((Number(prev.amount) * (rateObj.rate / 100)).toFixed(2)) : 0
                        }));
                      }}
                    >
                      <option value="">No Tax Applied</option>
                      {(settings.taxRates || []).map(r => (
                        <option key={r.id} value={r.id}>{r.name} ({r.rate}%)</option>
                      ))}
                    </select>
                    <Percent className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={14} />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Sector Allocation</label>
              <div className="relative">
                <select 
                  className="input-standard appearance-none pr-10 font-bold"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  {categories.map(c => <option key={c.id} value={c.name} className="bg-surface-100 text-surface-900">{c.name}</option>)}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={14} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest">Memo & Records</label>
                <div className="flex items-center gap-2">
                  {aiError && <span className="text-[8px] font-black text-danger uppercase animate-pulse">{aiError}</span>}
                  <button 
                    type="button"
                    onClick={handleSuggestCategory}
                    disabled={isSuggesting}
                    className="text-[9px] font-black text-primary flex items-center gap-1.5 hover:bg-primary/5 px-2 py-1 rounded transition-all disabled:opacity-50 uppercase tracking-widest"
                  >
                    <Sparkles size={10} strokeWidth={3} />
                    {isSuggesting ? 'Thinking...' : 'AI Assist'}
                  </button>
                </div>
              </div>
              <textarea 
                className="input-standard min-h-[100px] py-4 resize-none leading-relaxed font-medium text-sm"
                placeholder="Operational details for this record..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                maxLength={2000}
              />

              <AnimatePresence>
                {suggestedCategory && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="flex items-center justify-between p-3 bg-primary/5 rounded-2xl border border-primary/20 gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <Sparkles size={14} className="text-primary" />
                      <p className="text-[11px] font-bold text-primary">Suggesting <span className="underline">{suggestedCategory}</span></p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAcceptSuggestion}
                      className="px-4 py-1.5 bg-primary text-white rounded-xl text-[9px] font-black uppercase tracking-wider shadow-sm active:scale-95 transition-all"
                    >
                      Apply
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Operational Tags</label>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {formData.tags.map(tag => (
                    <span 
                      key={tag} 
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface-200 text-surface-900 rounded-xl text-[9px] font-black uppercase tracking-wider border border-surface-300"
                    >
                      #{tag}
                      <button 
                        type="button" 
                        onClick={() => handleRemoveTag(tag)}
                        className="text-surface-400 hover:text-surface-900"
                      >
                        <X size={10} strokeWidth={3} />
                      </button>
                    </span>
                  ))}
                  {formData.tags.length === 0 && <p className="text-[10px] text-surface-400 font-bold italic px-1 uppercase tracking-widest">No tags</p>}
                </div>
                
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400">
                    <TagIcon size={14} />
                  </div>
                  <input 
                    type="text"
                    placeholder="Search or create tags..."
                    className="input-standard pl-10 h-12 font-bold"
                    value={tagInput}
                    onChange={(e) => {
                      setTagInput(e.target.value);
                      setShowTagSuggestions(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (tagInput) handleAddTag(tagInput);
                      }
                    }}
                    onFocus={() => setShowTagSuggestions(true)}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <div className="space-y-2">
                <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Resource Owner</label>
                <div className="relative">
                  <select 
                    className="input-standard appearance-none pr-10 font-bold"
                    value={formData.memberId}
                    onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
                  >
                    {settings.members.map(m => <option key={m.id} value={m.id} className="bg-surface-100 text-surface-900">{m.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={14} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-surface-500 uppercase tracking-widest px-1">Settlement Method</label>
                <div className="relative">
                   <select 
                    className="input-standard appearance-none pr-10 font-bold"
                    value={formData.paidById}
                    onChange={(e) => setFormData({ ...formData, paidById: e.target.value })}
                  >
                    {settings.members.map(m => <option key={m.id} value={m.id} className="bg-surface-100 text-surface-900">{m.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={14} />
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Global Modal Actions - Sticky on Mobile */}
        <div className="sticky bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-surface-100 via-surface-100 to-transparent sm:bg-none flex flex-col sm:flex-row gap-3 border-t sm:border-none border-surface-200 backdrop-blur-md sm:backdrop-blur-none z-30">
          <button 
            type="button"
            onClick={onClose}
            className="btn-secondary w-full sm:w-1/3 py-4 font-black uppercase tracking-widest group"
          >
            <span className="group-hover:-translate-x-1 transition-transform inline-block mr-2">←</span>
            Discard
          </button>
          <button 
            type="submit"
            form="transaction-form"
            className="btn-primary w-full sm:w-2/3 py-4 font-black uppercase tracking-widest shadow-xl shadow-primary/20"
          >
            {transaction ? 'Update Record' : 'Confirm Entry'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
