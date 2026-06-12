import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Plus, 
  MoreVertical, 
  Trash2, 
  Edit2, 
  MessageSquare,
  ChevronDown,
  X,
  FileDown,
  ReceiptText,
  CheckSquare,
  Square,
  Check,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  LayoutList,
  Grid
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn, generateId } from '../lib/utils';
import { Transaction, TransactionType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { getCategorizationSuggestion } from '../services/geminiService';
import { StorageService } from '../services/storageService';
import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import { Percent } from 'lucide-react';

import { TransactionModal } from './TransactionModal';

export function Transactions() {
  const { transactions, categories, settings, addTransaction, updateTransaction, deleteTransaction, bulkDeleteTransactions, bulkUpdateTransactions, tags: globalTags } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<TransactionType | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  
  const currentYearStr = new Date().getFullYear().toString();
  const currentMonthStr = (new Date().getMonth() + 1).toString().padStart(2, '0');

  const [filterYear, setFilterYear] = useState<string>(currentYearStr);
  const [filterMonthOnly, setFilterMonthOnly] = useState<string>(currentMonthStr);
  const [filterTag, setFilterTag] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  
  // Bulk Actions State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkMoveOpen, setIsBulkMoveOpen] = useState(false);
  const [isCompactView, setIsCompactView] = useState(true);
  
  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.notes.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (t.tags || []).some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    
    let matchesYear = true;
    let matchesMonth = true;

    if (filterYear === 'all') {
      matchesYear = t.date.slice(0, 4) < currentYearStr;
      matchesMonth = filterMonthOnly === 'all' || t.date.startsWith(filterMonthOnly);
    } else {
      matchesYear = t.date.startsWith(filterYear);
      matchesMonth = filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly;
    }

    const matchesTag = filterTag === 'all' || (t.tags || []).includes(filterTag);
    
    const tDate = new Date(t.date);
    const matchesStartDate = !startDate || tDate >= new Date(startDate);
    const matchesEndDate = !endDate || tDate <= new Date(endDate);

    return matchesSearch && matchesType && matchesCategory && matchesYear && matchesMonth && matchesTag && matchesStartDate && matchesEndDate;
  });

  const timeframeTransactions = transactions.filter(t => {
    let matchesYear = true;
    let matchesMonth = true;

    if (filterYear === 'all') {
      matchesYear = t.date.slice(0, 4) < currentYearStr;
      matchesMonth = filterMonthOnly === 'all' || t.date.startsWith(filterMonthOnly);
    } else {
      matchesYear = t.date.startsWith(filterYear);
      matchesMonth = filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly;
    }
    return matchesYear && matchesMonth;
  });

  const totalIncome = timeframeTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = timeframeTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalCash = timeframeTransactions
    .filter(t => t.type === 'cash')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense + totalCash;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  const availableYears = Array.from(new Set(transactions.map(t => t.date.slice(0, 4))))
    .filter(y => y && /^\d{4}$/.test(y))
    .sort()
    .reverse();

  if (!availableYears.includes(currentYearStr)) {
    availableYears.unshift(currentYearStr);
  }

  const previousYears = availableYears.filter(year => year !== currentYearStr);
  const prevYearStr = (new Date().getFullYear() - 1).toString();
  if (!previousYears.includes(prevYearStr)) {
    previousYears.push(prevYearStr);
  }
  previousYears.sort().reverse();

  const previousMonthsFull: string[] = [];
  previousYears.forEach(year => {
    for (let m = 12; m >= 1; m--) {
      const monthStr = m.toString().padStart(2, '0');
      previousMonthsFull.push(`${year}-${monthStr}`);
    }
  });

  // Helper to get selected timeframe label for display
  const getSelectedTimeframeLabel = () => {
    if (filterYear === 'all') {
      if (filterMonthOnly === 'all') {
        return "All Previous Years";
      } else {
        const dateObj = new Date(filterMonthOnly + "-15");
        return dateObj.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
      }
    } else {
      if (filterMonthOnly === 'all') {
        return `Year ${filterYear}`;
      } else {
        const monthObj = monthsList.find(m => m.value === filterMonthOnly);
        return `${monthObj?.label || ''} ${filterYear}`;
      }
    }
  };

  const monthsList = [
    { value: 'all', label: 'All Months' },
    { value: '01', label: 'Jan' },
    { value: '02', label: 'Feb' },
    { value: '03', label: 'Mar' },
    { value: '04', label: 'Apr' },
    { value: '05', label: 'May' },
    { value: '06', label: 'Jun' },
    { value: '07', label: 'Jul' },
    { value: '08', label: 'Aug' },
    { value: '09', label: 'Sep' },
    { value: '10', label: 'Oct' },
    { value: '11', label: 'Nov' },
    { value: '12', label: 'Dec' },
  ];

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredTransactions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTransactions.map(t => t.id));
    }
  };

  const handleBulkDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${selectedIds.length} transactions?`)) {
      bulkDeleteTransactions(selectedIds);
      setSelectedIds([]);
    }
  };

  const handleBulkCategorize = (categoryName: string) => {
    bulkUpdateTransactions(selectedIds, { category: categoryName });
    setSelectedIds([]);
    setIsBulkMoveOpen(false);
  };

  const handleOpenModal = (t?: Transaction) => {
    setEditingTransaction(t || null);
    setIsModalOpen(true);
  };

  const handleExportCSV = () => {
    const csv = Papa.unparse(transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'transactions.csv');
    link.click();
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        let importedCount = 0;
        const currentMemberId = settings.members[0]?.id || 'default';

        results.data.forEach((row: any) => {
          // Normalize field names (case-insensitive and common synonyms)
          const findField = (synonyms: string[]) => {
            const key = Object.keys(row).find(k => synonyms.includes(k.toLowerCase().trim()));
            return key ? row[key] : null;
          };

          const rawAmount = findField(['amount', 'amt', 'value', 'total', 'price', 'cost', 'val']);
          const category = findField(['category', 'sector', 'tag', 'group', 'class']) || 'Uncategorized';
          const notes = findField(['notes', 'description', 'memo', 'note', 'details', 'notes']) || '';
          const rawDate = findField(['date', 'time', 'timestamp', 'day', 'created']);
          const rawType = findField(['type', 'kind', 'flow', 'transaction type', 'status']);
          const rawCurrency = findField(['currency', 'curr', 'code']);

          const amount = parseFloat(String(rawAmount));
          
          if (!isNaN(amount)) {
            // Deduce type
            let type: TransactionType = 'expense';
            if (rawType) {
              const t = String(rawType).toLowerCase();
              if (t.includes('income') || t.includes('credit') || t.includes('deposit') || t.includes('plus')) {
                type = 'income';
              }
            } else if (rawAmount !== null && String(rawAmount).includes('+')) {
              type = 'income';
            } else if (amount < 0) {
              type = 'expense';
            }

            // Clean amount
            const finalAmount = Math.abs(amount);

            // Parse Date
            let finalDate = new Date().toISOString().split('T')[0];
            if (rawDate) {
              const d = new Date(rawDate);
              if (!isNaN(d.getTime())) {
                finalDate = d.toISOString().split('T')[0];
              }
            }

            addTransaction({
              date: finalDate,
              amount: finalAmount,
              category: String(category),
              memberId: currentMemberId,
              notes: String(notes),
              type: type,
              paidById: currentMemberId,
              comments: [],
              currency: rawCurrency ? String(rawCurrency).toUpperCase() : settings.currency,
              tags: []
            });
            importedCount++;
          }
        });
        
        if (importedCount > 0) {
          alert(`Successfully imported ${importedCount} records.`);
        } else {
          alert("No valid records found. Ensure headers like 'Amount' and 'Category' exist.");
        }
        e.target.value = '';
      },
      error: (err) => {
        console.error("CSV Import Error:", err);
        alert("Failed to parse CSV file.");
      }
    });
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text('Expense Insights Report', 14, 20);
    const tableData = filteredTransactions.map(t => [
      t.date,
      t.category,
      t.notes,
      t.type,
      formatCurrency(t.amount, t.currency || settings.currency),
      t.taxAmount ? formatCurrency(t.taxAmount, t.currency || settings.currency) : '-'
    ]);
    autoTable(doc, {
      head: [['Date', 'Category', 'Notes', 'Type', 'Amount', 'Tax']],
      body: tableData,
      startY: 30,
    });
    doc.save('expenses_report.pdf');
  };

  return (
    <div className="space-y-4 md:space-y-6 pb-8">
      {/* Unified Financial Summary card (Matches Home component Financial Report layout beautifully!) */}
      <div 
        id="unified-financial-report-card" 
        className="space-y-4"
      >
        {/* Full-width premium gradient Total Balance card exactly like Home's stat-savings card */}
        <div 
          id="stat-savings" 
          className="card-professional flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 hover:shadow-xl transition-all border border-primary/25 dark:border-blue-900/60 bg-gradient-to-r from-[#172554] via-[#1E3A8A] to-[#2962FF] text-white shadow-lg shadow-blue-500/5 dark:from-[#0D1535] dark:via-[#111A3E] dark:to-[#17224D]"
        >
          <div className="flex items-center gap-3.5">
            <div className="p-2 sm:p-2.5 rounded-xl bg-white/10 border border-white/20 text-white shadow-inner shrink-0">
              <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-black text-blue-200/90 dark:text-blue-300/80 uppercase tracking-widest mb-1.5 leading-none">TOTAL Balance (Net Cash Flow)</p>
              <h4 id="timeframe-sum-balance" className={cn("text-2xl sm:text-3xl font-black tracking-tight tabular-nums leading-none", netBalance >= 0 ? "text-emerald-300 dark:text-emerald-400" : "text-rose-300 dark:text-rose-400")}>
                {formatCurrency(netBalance, settings.currency)}
              </h4>
            </div>
          </div>
          
          <div className="grid grid-cols-3 md:flex md:flex-wrap md:items-center gap-x-8 gap-y-4 w-full md:w-auto border-t md:border-t-0 md:border-l border-white/10 dark:border-surface-800/80 pt-4 md:pt-0 md:pl-6">
            <div className="font-sans">
              <p className="text-[10px] font-black text-blue-200/85 dark:text-blue-300/75 uppercase tracking-widest mb-2 leading-none">TOTAL INCOME</p>
              <div id="timeframe-sum-income" className="text-base sm:text-lg font-black text-emerald-300 dark:text-emerald-400 tracking-tight tabular-nums leading-none">
                {formatCurrency(totalIncome, settings.currency)}
              </div>
            </div>
            <div className="font-sans">
              <p className="text-[10px] font-black text-blue-200/85 dark:text-blue-300/75 uppercase tracking-widest mb-2 leading-none">TOTAL EXPENSE</p>
              <div id="timeframe-sum-expense" className="text-base sm:text-lg font-black text-rose-300 dark:text-rose-400 tracking-tight tabular-nums leading-none">
                {formatCurrency(totalExpense, settings.currency)}
              </div>
            </div>
            <div className="font-sans">
              <p className="text-[10px] font-black text-blue-200/85 dark:text-blue-300/75 uppercase tracking-widest mb-2 leading-none">TOTAL CASH</p>
              <div id="timeframe-sum-cash" className="text-base sm:text-lg font-black text-blue-300 dark:text-blue-300/95 tracking-tight tabular-nums leading-none">
                {formatCurrency(totalCash, settings.currency)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-6 card-professional p-6">
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-[250px] group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search transactions..." 
                className="input-standard pl-12 h-11"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
            <button onClick={handleExportCSV} className="btn-secondary whitespace-nowrap !px-3" title="Export CSV">
              <Download size={16} />
              <span className="text-[10px] uppercase font-bold">CSV</span>
            </button>
            <button onClick={handleExportPDF} className="btn-secondary whitespace-nowrap !px-3" title="Export PDF">
              <FileDown size={16} />
              <span className="text-[10px] uppercase font-bold">PDF</span>
            </button>
            <label className="btn-secondary whitespace-nowrap !px-3 cursor-pointer" title="Import CSV">
              <Upload size={16} />
              <span className="text-[10px] uppercase font-bold">Import</span>
              <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {selectedIds.length > 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 bg-black px-6 py-3 rounded-xl shadow-xl w-full md:w-auto"
            >
              <span className="text-[11px] font-bold text-white uppercase tracking-wider mr-2">
                {selectedIds.length} Selected
              </span>
              
              <div className="h-4 w-px bg-white/20 mx-1" />
              
              <div className="relative">
                <button 
                  onClick={() => setIsBulkMoveOpen(!isBulkMoveOpen)}
                  className="p-1.5 text-white/70 hover:text-white rounded-lg transition-all flex items-center gap-2"
                >
                  <Filter size={14} />
                  <span className="text-[10px] font-bold uppercase">Categorize</span>
                </button>
                
                <AnimatePresence>
                  {isBulkMoveOpen && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute left-0 top-full mt-2 w-56 bg-surface-100 rounded-xl shadow-2xl border border-surface-250 p-2 z-50"
                    >
                      <p className="text-[10px] font-bold text-surface-500 uppercase tracking-widest px-3 py-2 border-b border-surface-200 mb-1">Select Sector</p>
                      <div className="max-h-60 overflow-y-auto scrollbar-hide">
                        {categories.map(cat => (
                          <button
                            key={cat.id}
                            onClick={() => handleBulkCategorize(cat.name)}
                            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-surface-200 text-[12px] font-semibold text-surface-900 flex items-center justify-between group transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                              {cat.name}
                            </div>
                            <ChevronRight size={12} className="text-surface-400 opacity-0 group-hover:opacity-100" />
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button 
                onClick={handleBulkDelete}
                className="p-1.5 text-danger/70 hover:text-danger rounded-lg transition-all flex items-center gap-2"
              >
                <Trash2 size={14} />
                <span className="text-[10px] font-bold uppercase">Delete</span>
              </button>
              
              <button 
                onClick={() => setSelectedIds([])}
                className="p-1.5 text-white/30 hover:text-white rounded-lg transition-all ml-auto"
              >
                <X size={14} />
              </button>
            </motion.div>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 w-full">
              {/* List-wise Transaction Types button list - responsive in a single row without wrapping */}
              <div id="types-filter-segmented" className="flex flex-row flex-nowrap bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-1 gap-1 items-center shrink-0 w-full lg:w-auto overflow-x-auto scrollbar-hide">
                <button 
                  onClick={() => setFilterType('all')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 select-none whitespace-nowrap shrink-0",
                    filterType === 'all' 
                      ? "bg-white dark:bg-surface-800 text-blue-605 dark:text-blue-400 shadow-sm border border-surface-200/40 dark:border-surface-700 font-black" 
                      : "text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200 hover:bg-surface-150/30 dark:hover:bg-surface-800/20"
                  )}
                >
                  All Types
                </button>
                <button 
                  onClick={() => setFilterType('income')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1 select-none whitespace-nowrap shrink-0",
                    filterType === 'income' 
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-black shadow-sm" 
                      : "text-surface-500 dark:text-surface-400 hover:text-emerald-600 dark:hover:text-emerald-450 hover:bg-emerald-500/5"
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  Income
                </button>
                <button 
                  onClick={() => setFilterType('expense')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1 select-none whitespace-nowrap shrink-0",
                    filterType === 'expense' 
                      ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-black shadow-sm" 
                      : "text-surface-500 dark:text-surface-400 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-rose-500/5"
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  Expense
                </button>
                <button 
                  onClick={() => setFilterType('cash')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1 select-none whitespace-nowrap shrink-0",
                    filterType === 'cash' 
                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-black shadow-sm" 
                      : "text-surface-500 dark:text-surface-400 hover:text-blue-600 dark:hover:text-blue-450 hover:bg-blue-500/5"
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                  Cash
                </button>
              </div>

              {/* standard/minimize view button together with Month/Year selectors on its right side */}
              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto lg:justify-end">
                {/* View Density Toggle Button - styled in beautiful, compact small size */}
                <button 
                  onClick={() => setIsCompactView(!isCompactView)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-800 text-[9px] font-extrabold uppercase tracking-widest transition-all select-none whitespace-nowrap shrink-0 bg-surface-50 hover:bg-surface-150 text-surface-600 dark:bg-surface-900/40 dark:text-surface-300 dark:hover:bg-surface-800 active:scale-95 shadow-sm"
                  title={isCompactView ? "Show Normal Cards" : "Minimize view to optimize space"}
                >
                  {isCompactView ? <Maximize2 size={11} strokeWidth={2.5} /> : <Minimize2 size={11} strokeWidth={2.5} />}
                  <span>{isCompactView ? "Standard" : "Minimize"}</span>
                </button>

                {/* Highly visible Professional Date Filter selectors (Month left of Year) */}
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <select 
                      className="bg-blue-50/50 hover:bg-blue-100/50 dark:bg-blue-950/20 dark:hover:bg-blue-900/30 border border-blue-200/60 dark:border-blue-900/40 text-blue-800 dark:text-blue-300 text-[10px] font-extrabold uppercase tracking-wider rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-blue-500/25 appearance-none pr-8 cursor-pointer shadow-sm min-w-[130px]"
                      value={filterMonthOnly}
                      onChange={(e) => setFilterMonthOnly(e.target.value)}
                    >
                      {filterYear === 'all' ? (
                        <>
                          <option value="all" className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">All Previous Months</option>
                          {previousMonthsFull.map(m => {
                            const dateObj = new Date(m + "-15");
                            const label = dateObj.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
                            return (
                              <option key={m} value={m} className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">
                                {label}
                              </option>
                            );
                          })}
                        </>
                      ) : (
                        monthsList.map(m => (
                          <option key={m.value} value={m.value} className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">
                            {m.value === 'all' ? m.label : `${m.label} ${filterYear}`}
                          </option>
                        ))
                      )}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-500 dark:text-blue-400 pointer-events-none" size={11} strokeWidth={2.5} />
                  </div>

                  <div className="relative">
                    <select 
                      className="bg-blue-50/50 hover:bg-blue-100/50 dark:bg-blue-950/20 dark:hover:bg-blue-900/30 border border-blue-200/60 dark:border-blue-900/40 text-blue-800 dark:text-blue-300 text-[10px] font-extrabold uppercase tracking-wider rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-blue-500/25 appearance-none pr-8 cursor-pointer shadow-sm min-w-[95px]"
                      value={filterYear}
                      onChange={(e) => {
                        setFilterYear(e.target.value);
                        setFilterMonthOnly('all');
                      }}
                    >
                      <option value={currentYearStr} className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">Year {currentYearStr}</option>
                      <option value="all" className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">PRE YEAR!</option>
                      {availableYears.filter(year => year !== currentYearStr).map(year => (
                        <option key={year} value={year} className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">
                          Year {year}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-500 dark:text-blue-400 pointer-events-none" size={11} strokeWidth={2.5} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transaction List */}
      <div className={cn("space-y-4", isCompactView ? "space-y-2" : "space-y-4")}>
        {/* Desktop View */}
        <div className="hidden md:block card-professional !p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-50 dark:bg-surface-950/20 border-b border-surface-200 dark:border-surface-850">
                  <th className={cn("px-6 w-10", isCompactView ? "py-2" : "py-3")}>
                    <button 
                      onClick={handleSelectAll}
                      className={cn(
                        "p-1.5 rounded transition-all",
                        selectedIds.length === filteredTransactions.length && filteredTransactions.length > 0
                          ? "text-primary bg-primary/10"
                          : "text-surface-300 hover:text-black"
                      )}
                    >
                      {selectedIds.length === filteredTransactions.length && filteredTransactions.length > 0 
                        ? <CheckSquare size={16} strokeWidth={2.5} /> 
                        : <Square size={16} strokeWidth={2} />
                      }
                    </button>
                  </th>
                  <th className={cn("px-3 text-[10px] font-bold text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Date</th>
                  <th className={cn("px-6 text-[10px] font-bold text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Category</th>
                  <th className={cn("px-6 text-[10px] font-bold text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Notes</th>
                  <th className={cn("px-6 text-[10px] font-bold text-surface-500 uppercase tracking-widest", isCompactView ? "py-2" : "py-3")}>Author</th>
                  <th className={cn("px-6 text-[10px] font-bold text-surface-500 uppercase tracking-widest text-right", isCompactView ? "py-2" : "py-3")}>Amount</th>
                  <th className={cn("px-6 text-[10px] font-bold text-surface-500 uppercase tracking-widest text-right", isCompactView ? "py-2" : "py-3")}>Tax</th>
                  <th className={cn("px-6 text-[10px] font-bold text-surface-500 uppercase tracking-widest text-right", isCompactView ? "py-2" : "py-3")}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                {filteredTransactions.map((t) => (
                  <TransactionRow 
                    key={t.id} 
                    transaction={t} 
                    settings={settings}
                    categories={categories}
                    isSelected={selectedIds.includes(t.id)}
                    onSelect={() => handleToggleSelect(t.id)}
                    onEdit={() => handleOpenModal(t)}
                    onDelete={() => deleteTransaction(t.id)}
                    isCompact={isCompactView}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile View */}
        <div className={cn("md:hidden", isCompactView ? "space-y-2" : "space-y-3")}>
          {filteredTransactions.map((t) => (
            <TransactionCard
              key={t.id}
              transaction={t}
              settings={settings}
              categories={categories}
              isSelected={selectedIds.includes(t.id)}
              onSelect={() => handleToggleSelect(t.id)}
              onEdit={() => handleOpenModal(t)}
              onDelete={() => deleteTransaction(t.id)}
              isCompact={isCompactView}
            />
          ))}
        </div>

        {filteredTransactions.length === 0 && (
          <div className="card-professional py-20 text-center border-dashed">
             <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center">
                   <ReceiptText size={32} className="text-surface-200" strokeWidth={1} />
                </div>
                <div>
                  <p className="font-bold text-surface-900 text-lg tracking-tight">No Transactions Found</p>
                  <p className="text-sm text-surface-500 mt-1 max-w-sm mx-auto leading-relaxed">Adjust your filters or add a new record to get started.</p>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Screen-specific FAB at standard android position */}
      <button
        id="fab-transactions-trigger"
        onClick={() => handleOpenModal()}
        className="fixed right-6 bottom-24 md:right-8 md:bottom-8 z-40 bg-primary text-white h-14 w-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all outline-none border border-white/20 select-none hover:brightness-110"
        style={{ boxShadow: `0 10px 25px -4px rgba(41, 98, 255, 0.4)` }}
        title="Add Transaction"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      <AnimatePresence>
        {isModalOpen && (
          <TransactionModal 
            onClose={() => setIsModalOpen(false)} 
            transaction={editingTransaction}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TransactionCard({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete, isCompact }: any) {
  const category = categories.find((c: any) => c.name === t.category);
  const member = settings.members.find((m: any) => m.id === t.memberId);
  const taxRate = settings.taxRates?.find((r: any) => r.id === t.taxRateId);

  if (isCompact) {
    return (
      <div className={cn(
        "card-professional p-2.5 px-3 hover:shadow-md transition-all border border-surface-200 dark:border-surface-800/80 bg-white dark:bg-surface-900 flex items-center justify-between gap-3 text-xs shadow-sm rounded-xl",
        isSelected ? "border-primary ring-1 ring-primary/20 bg-primary/[0.02]" : ""
      )}>
        {/* Left: Checkbox & Small Indicator icon */}
        <div className="flex items-center gap-2 shrink-0">
          <button 
            onClick={onSelect}
            className={cn(
              "p-0.5 rounded text-surface-300 hover:text-black transition-all",
              isSelected && "text-primary bg-primary/10"
            )}
          >
            {isSelected ? <CheckSquare size={15} strokeWidth={2.5} /> : <Square size={15} />}
          </button>
          
          <div 
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm transition-transform hover:scale-105" 
            style={{ backgroundColor: category?.color || '#94a3b8' }}
          >
            <ReceiptText size={13} />
          </div>
        </div>

        {/* Center Name/Date and truncated description */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-bold text-surface-900 leading-none text-[11px]">{t.category}</span>
            <span className="text-[9px] font-bold text-surface-400 tabular-nums leading-none">
              {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
            </span>
          </div>
          <p className="text-[10px] text-surface-500 truncate mt-1 leading-none max-w-[190px]">
            {t.notes || <span className="opacity-40 italic">No description</span>}
          </p>
        </div>

        {/* Right Info: Amount & Author and Quick actions */}
        <div className="flex items-center gap-2 shrink-0 text-right">
          <div>
            <p className={cn(
              "text-xs font-black tabular-nums tracking-tight leading-none",
              t.type === 'income' ? 'text-success' : t.type === 'cash' ? 'text-blue-500 dark:text-blue-400' : 'text-surface-900 dark:text-surface-150'
            )}>
              {t.type === 'income' || t.type === 'cash' ? '+' : '-'}{formatCurrency(t.amount, t.currency || settings.currency)}
            </p>
            <div className="flex items-center justify-end gap-1 mt-0.5 leading-none">
              <div 
                className="w-3 h-3 rounded-full flex items-center justify-center text-[6px] font-black text-white shadow-sm shrink-0 uppercase" 
                style={{ backgroundColor: member?.color || '#3b82f6' }}
                title={member?.name}
              >
                {member?.name ? member.name[0] : 'S'}
              </div>
              <span className="text-[8px] font-bold text-surface-400 uppercase tracking-tight leading-none">{member?.name?.split(' ')[0]}</span>
            </div>
          </div>

          <div className="h-4 w-px bg-surface-205 dark:bg-surface-800" />

          {/* Mini Quick Actions */}
          <div className="flex items-center gap-0.5">
            <button onClick={onEdit} className="p-1 px-1.5 text-surface-400 hover:text-black hover:bg-surface-100 rounded-md transition-all shrink-0">
              <Edit2 size={12} />
            </button>
            <button onClick={onDelete} className="p-1 px-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-md transition-all shrink-0">
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "card-professional p-3.5 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800/80 shadow-sm rounded-xl",
      isSelected ? "border-primary ring-1 ring-primary/20 bg-primary/[0.01]" : ""
    )}>
       <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5">
             <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: category?.color || '#94a3b8' }}>
                <ReceiptText size={18} />
             </div>
             <div>
                <h4 className="font-bold text-surface-900 text-xs leading-snug">{t.category}</h4>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="text-[10px] font-semibold text-surface-500">
                    {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
                  </p>
                  {taxRate && (
                    <span className="inline-flex items-center gap-1 px-1 py-0.5 bg-primary/5 text-primary text-[7px] font-black uppercase rounded border border-primary/10">
                      <Percent size={7} /> {taxRate.name}
                    </span>
                  )}
                </div>
             </div>
          </div>
          <div className="text-right">
             <p className={cn(
                "text-base font-black tabular-nums tracking-tight leading-none",
                t.type === 'income' ? 'text-success' : t.type === 'cash' ? 'text-blue-500 dark:text-blue-400' : 'text-surface-900 dark:text-surface-150'
              )}>
               {t.type === 'income' || t.type === 'cash' ? '+' : '-'}{formatCurrency(t.amount, t.currency || settings.currency)}
             </p>
             {t.taxAmount > 0 && (
               <p className="text-[9px] font-bold text-surface-400 tabular-nums mt-0.5 leading-none">
                 Inc. {formatCurrency(t.taxAmount, t.currency || settings.currency)} tax
               </p>
             )}
              <div className="flex items-center justify-end gap-1 mt-1 leading-none">
                 <div className="w-3.5 h-3.5 rounded flex items-center justify-center text-[7px] font-black text-white shadow-sm shrink-0" style={{ backgroundColor: member?.color || '#3b82f6' }}>
                   {member?.name[0]}
                 </div>
                 <span className="text-[9px] font-bold text-surface-405 uppercase tracking-tight leading-none">{member?.name?.split(' ')[0]}</span>
              </div>
          </div>
       </div>

      <div className="bg-surface-50 dark:bg-surface-950/20 p-2.5 rounded-lg mb-2.5 border border-surface-100 dark:border-surface-850">
        <p className="text-[11px] text-surface-605 font-medium leading-relaxed">
          {t.notes || <span className="opacity-40 italic font-normal">No description</span>}
        </p>
      </div>

       <div className="flex items-center justify-between pt-2.5 border-t border-surface-100 dark:border-surface-850">
          <button 
            onClick={onSelect}
            className={cn(
              "flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider transition-all",
              isSelected ? "text-primary" : "text-surface-400"
            )}
          >
            {isSelected ? <CheckSquare size={14} /> : <Square size={14} />}
            {isSelected ? 'Selected' : 'Select'}
          </button>

          <div className="flex items-center gap-1">
             <button onClick={onEdit} className="p-1 px-1.5 text-surface-400 hover:text-black hover:bg-surface-100 rounded-lg transition-all">
                <Edit2 size={13} />
             </button>
             <button onClick={onDelete} className="p-1 px-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-all">
                <Trash2 size={13} />
             </button>
          </div>
       </div>
    </div>
  );
}

function TransactionRow({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete, isCompact }: any) {
  const category = categories.find((c: any) => c.name === t.category);
  const member = settings.members.find((m: any) => m.id === t.memberId);

  return (
    <tr className={cn(
      "hover:bg-surface-50 dark:hover:bg-surface-900/40 transition-all group",
      isSelected && "bg-primary/[0.04] dark:bg-primary/[0.02]",
      isCompact ? "border-b border-surface-150/60 dark:border-surface-800" : "border-b border-surface-200/80 dark:border-surface-850"
    )}>
      <td className={cn("px-5", isCompact ? "py-1" : "py-2.5")}>
        <button 
          onClick={onSelect}
          className={cn(
            "p-1 rounded transition-all",
            isSelected ? "text-primary bg-primary/10" : "text-surface-200 hover:text-black dark:text-surface-700 dark:hover:text-surface-350"
          )}
        >
          {isSelected ? <CheckSquare size={isCompact ? 14 : 16} strokeWidth={2.5} /> : <Square size={isCompact ? 14 : 16} strokeWidth={2} />}
        </button>
      </td>
      <td className={cn("px-3 whitespace-nowrap font-bold text-surface-606", isCompact ? "py-1 text-[10px]" : "py-2.5 text-xs")}>
        {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
      </td>
      <td className={cn("px-5 whitespace-nowrap", isCompact ? "py-1" : "py-2.5")}>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full shadow-sm shrink-0" style={{ backgroundColor: category?.color || '#94a3b8' }} />
          <span className={cn("font-black text-surface-900 tracking-tight", isCompact ? "text-[10px]" : "text-xs")}>{t.category}</span>
        </div>
      </td>
      <td className={cn("px-5", isCompact ? "py-1" : "py-2.5")}>
        <p className={cn("truncate leading-normal", isCompact ? "text-[10px] text-surface-500 max-w-[200px]" : "text-[12px] text-surface-605 max-w-[280px] font-medium")}>{t.notes || <span className="opacity-40 italic">-</span>}</p>
      </td>
      <td className={cn("px-5 whitespace-nowrap", isCompact ? "py-1" : "py-2.5")}>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-black text-white uppercase shadow-sm shrink-0" style={{ backgroundColor: member?.color || '#3b82f6' }}>
            {member?.name[0]}
          </div>
          <span className="text-[10px] font-bold text-surface-500 uppercase tracking-tight">{member?.name?.split(' ')[0]}</span>
        </div>
      </td>
      <td className={cn("px-5 whitespace-nowrap text-right", isCompact ? "py-1" : "py-2.5")}>
        <span className={cn(
          "font-black tabular-nums tracking-tight",
          isCompact ? "text-[11px]" : "text-xs",
          t.type === 'income' ? 'text-success' : t.type === 'cash' ? 'text-blue-500 dark:text-blue-400' : 'text-surface-900 dark:text-surface-150'
        )}>
          {t.type === 'income' || t.type === 'cash' ? '+' : '-'}{formatCurrency(t.amount, t.currency || settings.currency)}
        </span>
      </td>
      <td className={cn("px-5 whitespace-nowrap text-right", isCompact ? "py-1" : "py-2.5")}>
        {t.taxAmount > 0 ? (
          <div className="flex flex-col items-end leading-none">
             <span className={cn("font-bold text-surface-900 tabular-nums", isCompact ? "text-[10px]" : "text-xs")}>
               {formatCurrency(t.taxAmount, t.currency || settings.currency)}
             </span>
             {t.taxRateId && (
               <span className="text-[7px] font-black text-surface-400 uppercase tracking-widest mt-0.5">
                 {settings.taxRates?.find((r: any) => r.id === t.taxRateId)?.name}
               </span>
             )}
          </div>
        ) : (
          <span className="text-[10px] text-surface-300 font-medium">-</span>
        )}
      </td>
      <td className={cn("px-5 whitespace-nowrap text-right", isCompact ? "py-1" : "py-2.5")}>
        <div className="flex items-center justify-end gap-1">
          <button onClick={onEdit} className="p-1 px-1.5 text-surface-400 hover:text-black dark:hover:text-white hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg transition-all">
            <Edit2 size={13} />
          </button>
          <button onClick={onDelete} className="p-1 px-1.5 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-all">
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
