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
  TrendingDown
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

  const netBalance = totalIncome - totalExpense;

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
        return dateObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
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
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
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
      {/* Timeframe Summary Stats */}
      <div id="timeframe-summary-cards" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div id="timeframe-card-income" className="card-professional flex items-center gap-4 !p-5 border-surface-200 hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="p-3 bg-success/10 text-success rounded-xl border border-success/10 group-hover:border-success/30 transition-colors">
            <TrendingUp size={22} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest leading-none mb-1">Total Income</p>
            <h4 id="timeframe-sum-income" className="text-xl md:text-2xl font-black text-surface-900 tracking-tight tabular-nums mt-0.5">
              {formatCurrency(totalIncome, settings.currency)}
            </h4>
            <span className="text-[9px] text-surface-400 font-bold tracking-wider uppercase mt-1 block">
              In {getSelectedTimeframeLabel()}
            </span>
          </div>
        </div>

        <div id="timeframe-card-expense" className="card-professional flex items-center gap-4 !p-5 border-surface-200 hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="p-3 bg-danger/10 text-danger rounded-xl border border-danger/10 group-hover:border-danger/30 transition-colors">
            <TrendingDown size={22} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest leading-none mb-1">Total Expenses</p>
            <h4 id="timeframe-sum-expense" className="text-xl md:text-2xl font-black text-surface-900 tracking-tight tabular-nums mt-0.5">
              {formatCurrency(totalExpense, settings.currency)}
            </h4>
            <span className="text-[9px] text-surface-400 font-bold tracking-wider uppercase mt-1 block">
              In {getSelectedTimeframeLabel()}
            </span>
          </div>
        </div>

        <div id="timeframe-card-balance" className="card-professional flex items-center gap-4 !p-5 border-surface-200 hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className={cn(
            "p-3 rounded-xl border transition-colors",
            netBalance >= 0 
              ? "bg-primary/10 text-primary border-primary/10 group-hover:border-primary/30" 
              : "bg-amber-500/10 text-amber-600 border-amber-500/10 group-hover:border-amber-500/30"
          )}>
            <ReceiptText size={22} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-[9px] font-black text-surface-500 uppercase tracking-widest leading-none mb-1">Net Balance</p>
            <h4 id="timeframe-sum-balance" className={cn("text-xl md:text-2xl font-black tracking-tight tabular-nums mt-0.5",
              netBalance >= 0 ? "text-primary" : "text-amber-600"
            )}>
              {formatCurrency(netBalance, settings.currency)}
            </h4>
            <span className="text-[9px] text-surface-400 font-bold tracking-wider uppercase mt-1 block">
              For {getSelectedTimeframeLabel()}
            </span>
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
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <select 
                  className="bg-surface-50 border border-surface-200 text-[10px] font-bold uppercase tracking-wider text-surface-600 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 appearance-none pr-10"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                >
                  <option value="all">Types</option>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={12} strokeWidth={3} />
              </div>

              <div className="relative">
                <select 
                  className="bg-surface-50 border border-surface-200 text-[10px] font-bold uppercase tracking-wider text-surface-600 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 appearance-none pr-10"
                  value={filterYear}
                  onChange={(e) => {
                    setFilterYear(e.target.value);
                    setFilterMonthOnly('all');
                  }}
                >
                  <option value={currentYearStr}>Year {currentYearStr}</option>
                  <option value="all">PRE YEAR!</option>
                  {availableYears.filter(year => year !== currentYearStr).map(year => (
                    <option key={year} value={year}>
                      Year {year}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={12} strokeWidth={3} />
              </div>

              <div className="relative">
                <select 
                  className="bg-surface-50 border border-surface-200 text-[10px] font-bold uppercase tracking-wider text-surface-600 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 appearance-none pr-10"
                  value={filterMonthOnly}
                  onChange={(e) => setFilterMonthOnly(e.target.value)}
                >
                  {filterYear === 'all' ? (
                    <>
                      <option value="all">All Previous Months</option>
                      {previousMonthsFull.map(m => {
                        const dateObj = new Date(m + "-15");
                        const label = dateObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
                        return (
                          <option key={m} value={m}>
                            {label}
                          </option>
                        );
                      })}
                    </>
                  ) : (
                    monthsList.map(m => (
                      <option key={m.value} value={m.value}>
                        {m.value === 'all' ? m.label : `${m.label} ${filterYear}`}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={12} strokeWidth={3} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transaction List */}
      <div className="space-y-4">
        {/* Desktop View */}
        <div className="hidden md:block card-professional !p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-50 border-b border-surface-200">
                  <th className="px-6 py-4 w-10">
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
                        ? <CheckSquare size={18} strokeWidth={2.5} /> 
                        : <Square size={18} strokeWidth={2} />
                      }
                    </button>
                  </th>
                  <th className="px-3 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest">Date</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest">Category</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest">Notes</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest">Author</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest text-right">Amount</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest text-right">Tax</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-surface-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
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
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile View */}
        <div className="md:hidden space-y-4">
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

function TransactionCard({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete }: any) {
  const category = categories.find((c: any) => c.name === t.category);
  const member = settings.members.find((m: any) => m.id === t.memberId);
  const taxRate = settings.taxRates?.find((r: any) => r.id === t.taxRateId);

  return (
    <div className={cn(
      "card-professional transition-all",
      isSelected ? "border-primary ring-1 ring-primary/20" : ""
    )}>
       <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-sm" style={{ backgroundColor: category?.color || '#94a3b8' }}>
                <ReceiptText size={20} />
             </div>
             <div>
                <h4 className="font-bold text-surface-900 text-sm">{t.category}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-[11px] font-medium text-surface-500">
                    {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
                  </p>
                  {taxRate && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-primary/5 text-primary text-[8px] font-bold uppercase rounded border border-primary/10">
                      <Percent size={8} /> {taxRate.name}
                    </span>
                  )}
                </div>
             </div>
          </div>
          <div className="text-right">
             <p className={cn(
               "text-lg font-bold tabular-nums",
               t.type === 'income' ? 'text-success' : 'text-surface-900'
             )}>
               {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, t.currency || settings.currency)}
             </p>
             {t.taxAmount > 0 && (
               <p className="text-[10px] font-bold text-surface-400 tabular-nums">
                 Inc. {formatCurrency(t.taxAmount, t.currency || settings.currency)} tax
               </p>
             )}
             <div className="flex items-center justify-end gap-1.5 mt-1">
                <div className="w-4 h-4 rounded flex items-center justify-center text-[8px] font-bold text-white shadow-sm" style={{ backgroundColor: member?.color || '#3b82f6' }}>
                  {member?.name[0]}
                </div>
                <span className="text-[10px] font-semibold text-surface-500 uppercase tracking-tight">{member?.name}</span>
             </div>
          </div>
       </div>

      <div className="bg-surface-50 p-3 rounded-lg mb-4 border border-surface-100">
        <p className="text-xs text-surface-600 font-medium">
          {t.notes || <span className="opacity-40 italic font-normal">No description</span>}
        </p>
      </div>

       <div className="flex items-center justify-between pt-4 border-t border-surface-100">
          <button 
            onClick={onSelect}
            className={cn(
              "flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all",
              isSelected ? "text-primary" : "text-surface-400"
            )}
          >
            {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
            {isSelected ? 'Selected' : 'Select'}
          </button>

          <div className="flex items-center gap-2">
             <button onClick={onEdit} className="p-2 text-surface-400 hover:text-black hover:bg-surface-100 rounded-lg transition-all">
                <Edit2 size={16} />
             </button>
             <button onClick={onDelete} className="p-2 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-all">
                <Trash2 size={16} />
             </button>
          </div>
       </div>
    </div>
  );
}

function TransactionRow({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete }: any) {
  const category = categories.find((c: any) => c.name === t.category);
  const member = settings.members.find((m: any) => m.id === t.memberId);

  return (
    <tr className={cn(
      "hover:bg-surface-50 transition-all group",
      isSelected && "bg-primary/[0.04]"
    )}>
      <td className="px-6 py-4">
        <button 
          onClick={onSelect}
          className={cn(
            "p-1.5 rounded transition-all",
            isSelected ? "text-primary bg-primary/10" : "text-surface-200 hover:text-black"
          )}
        >
          {isSelected ? <CheckSquare size={18} strokeWidth={2.5} /> : <Square size={18} strokeWidth={2} />}
        </button>
      </td>
      <td className="px-3 py-4 whitespace-nowrap text-xs font-semibold text-surface-600">
        {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: category?.color || '#94a3b8' }} />
          <span className="text-xs font-bold text-surface-900 tracking-tight">{t.category}</span>
        </div>
      </td>
      <td className="px-6 py-4">
        <p className="text-[13px] text-surface-700 truncate max-w-[280px] font-medium leading-relaxed">{t.notes || <span className="opacity-40 italic">-</span>}</p>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded flex items-center justify-center text-[8px] font-bold text-white uppercase shadow-sm" style={{ backgroundColor: member?.color || '#3b82f6' }}>
            {member?.name[0]}
          </div>
          <span className="text-[10px] font-semibold text-surface-500 uppercase tracking-tight">{member?.name}</span>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right">
        <span className={cn(
          "text-sm font-bold tabular-nums tracking-tight",
          t.type === 'income' ? 'text-success' : 'text-surface-900'
        )}>
          {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, t.currency || settings.currency)}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right">
        {t.taxAmount > 0 ? (
          <div className="flex flex-col items-end">
             <span className="text-xs font-bold text-surface-900 tabular-nums">
               {formatCurrency(t.taxAmount, t.currency || settings.currency)}
             </span>
             {t.taxRateId && (
               <span className="text-[8px] font-bold text-surface-400 uppercase tracking-widest">
                 {settings.taxRates?.find((r: any) => r.id === t.taxRateId)?.name}
               </span>
             )}
          </div>
        ) : (
          <span className="text-xs text-surface-300 font-medium">-</span>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-1">
          <button onClick={onEdit} className="p-2 text-surface-400 hover:text-black hover:bg-surface-100 rounded-lg transition-all">
            <Edit2 size={16} />
          </button>
          <button onClick={onDelete} className="p-2 text-surface-400 hover:text-danger hover:bg-danger/5 rounded-lg transition-all">
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
}
