import React, { useState, useMemo, useEffect } from 'react';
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
  Grid,
  CreditCard
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, formatPdfCurrency, cn, generateId } from '../lib/utils';
import { Transaction, TransactionType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { getCategorizationSuggestion } from '../services/geminiService';
import { StorageService } from '../services/storageService';
import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import { Percent } from 'lucide-react';

import { TransactionModal } from './TransactionModal';
import { ConfirmModal } from './ConfirmModal';

export function Transactions() {
  const { transactions, categories, settings, addTransaction, updateTransaction, deleteTransaction, bulkDeleteTransactions, bulkUpdateTransactions, tags: globalTags, addToast } = useApp();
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
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = (t.notes || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (t.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (t.tags || []).some(tag => (tag || '').toLowerCase().includes(searchTerm.toLowerCase()));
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
    setIsDeleteModalOpen(true);
  };

  const confirmBulkDelete = () => {
    bulkDeleteTransactions(selectedIds);
    setSelectedIds([]);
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
          addToast?.(`Successfully imported ${importedCount} records.`, 'success');
        } else {
          addToast?.("No valid records found. Ensure headers like 'Amount' and 'Category' exist.", 'error');
        }
        e.target.value = '';
      },
      error: (err) => {
        console.error("CSV Import Error:", err);
        addToast?.("Failed to parse CSV file.", 'error');
      }
    });
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      const timeframeLabel = getSelectedTimeframeLabel();
      const reportDate = new Date().toLocaleDateString(undefined, { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });

      // Target transactions based on current filter/timeframe
      const targetTxns = filteredTransactions.length > 0 ? filteredTransactions : timeframeTransactions;

      // Header Banner
      doc.setFillColor(56, 109, 246); // Primary Blue
      doc.rect(0, 0, 210, 34, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('Monthly Spending Report', 14, 16);

      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`Period: ${timeframeLabel}   |   Generated: ${reportDate}`, 14, 26);

      // Financial Summary Block
      const expTotal = targetTxns.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
      const incTotal = targetTxns.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
      const cashTotal = targetTxns.filter(t => t.type === 'cash').reduce((acc, t) => acc + t.amount, 0);
      const netTotal = incTotal - expTotal + cashTotal;

      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, 40, 182, 24, 2, 2, 'F');

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text('TOTAL EXPENSE', 20, 48);
      doc.text('TOTAL INCOME', 66, 48);
      doc.text('CASH TRANSACTIONS', 112, 48);
      doc.text('NET BALANCE', 158, 48);

      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(225, 29, 72); // Rose
      doc.text(formatPdfCurrency(expTotal, settings.currency), 20, 57);

      doc.setTextColor(16, 185, 129); // Emerald
      doc.text(formatPdfCurrency(incTotal, settings.currency), 66, 57);

      doc.setTextColor(37, 99, 235); // Blue
      doc.text(formatPdfCurrency(cashTotal, settings.currency), 112, 57);

      if (netTotal >= 0) {
        doc.setTextColor(16, 185, 129);
      } else {
        doc.setTextColor(225, 29, 72);
      }
      doc.text(formatPdfCurrency(netTotal, settings.currency), 158, 57);

      // Transactions Table
      const tableData = targetTxns.map(t => [
        t.date,
        t.category || 'Uncategorized',
        t.notes || '-',
        t.type ? t.type.toUpperCase() : 'EXPENSE',
        formatPdfCurrency(t.amount, settings.currency),
        t.taxAmount ? formatPdfCurrency(t.taxAmount, settings.currency) : '-'
      ]);

      autoTable(doc, {
        head: [['Date', 'Category', 'Description / Note', 'Type', 'Amount', 'Tax']],
        body: tableData,
        startY: 70,
        headStyles: {
          fillColor: [56, 109, 246],
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 9
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 3,
          valign: 'middle'
        },
        columnStyles: {
          0: { cellWidth: 24 },
          1: { cellWidth: 32 },
          2: { cellWidth: 'auto' },
          3: { cellWidth: 22 },
          4: { cellWidth: 28, halign: 'right' },
          5: { cellWidth: 20, halign: 'right' }
        },
        didDrawPage: (data) => {
          const pageCount = (doc as any).internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount} - Monthly Spending Report`,
            14,
            doc.internal.pageSize.height - 10
          );
        }
      });

      const sanitizedLabel = timeframeLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
      doc.save(`spending_report_${sanitizedLabel}.pdf`);
      addToast?.('Monthly spending report downloaded as PDF!', 'success');
    } catch (err) {
      console.error('Failed to export PDF:', err);
      addToast?.('Failed to generate PDF report', 'error');
    }
  };

  return (
    <div className="space-y-4 md:space-y-6 pb-36 sm:pb-40 md:pb-12">
      {/* Structured Financial Summary Grids */}
      <div id="financial-summary-layout" className="space-y-4">
        {/* Blue Header Section */}
        <div className="bg-[#386df6] -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 px-4 sm:px-6 pt-6 sm:pt-10 pb-16 sm:pb-24 rounded-b-[32px] sm:rounded-b-[40px] text-white">
           <div className="text-center max-w-2xl mx-auto mt-4 sm:mt-6">
              <h2 className="text-3xl sm:text-[32px] font-bold tracking-tight tabular-nums mb-0.5 sm:mb-1">
                 {netBalance >= 0 ? '+' : ''}{formatCurrency(netBalance, settings.currency).replace(/\.\d+$/, '')}
              </h2>
              <p className="text-blue-100/90 font-medium text-xs sm:text-sm">Total Balance</p>
           </div>
        </div>

        {/* Overlapping Summary Cards */}
        <div className="px-4 sm:px-6 -mt-12 sm:-mt-16 relative z-10 max-w-2xl mx-auto">
           <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <div className="bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border border-surface-200 dark:border-surface-700 flex flex-col justify-between">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0 mb-1 sm:mb-0">
                    <p className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px] sm:text-sm">Income</p>
                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 hidden sm:flex">
                       <ArrowUpRight size={12} className="sm:w-4 sm:h-4" strokeWidth={3} />
                    </div>
                 </div>
                 <h3 className="text-[13px] sm:text-2xl font-bold text-surface-900 dark:text-white tracking-tight truncate">{formatCurrency(totalIncome, settings.currency).replace(/\.\d+$/, '')}</h3>
                 <p className="text-[9px] sm:text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-0.5 sm:mt-2">
                    {timeframeTransactions.filter(t => t.type === 'income').length} Txns
                 </p>
              </div>

              <div className="bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border border-surface-200 dark:border-surface-700 flex flex-col justify-between">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0 mb-1 sm:mb-0">
                    <p className="text-blue-600 dark:text-blue-400 font-bold text-[10px] sm:text-sm">Cash</p>
                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 hidden sm:flex">
                       <CreditCard size={12} className="sm:w-4 sm:h-4" strokeWidth={3} />
                    </div>
                 </div>
                 <h3 className="text-[13px] sm:text-2xl font-bold text-surface-900 dark:text-white tracking-tight truncate">{formatCurrency(totalCash, settings.currency).replace(/\.\d+$/, '')}</h3>
                 <p className="text-[9px] sm:text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-0.5 sm:mt-2">
                    {timeframeTransactions.filter(t => t.type === 'cash').length} Txns
                 </p>
              </div>
              
              <div className="bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border border-surface-200 dark:border-surface-700 flex flex-col justify-between">
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0 mb-1 sm:mb-0">
                    <p className="text-rose-600 dark:text-rose-400 font-bold text-[10px] sm:text-sm">Expenses</p>
                    <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 hidden sm:flex">
                       <TrendingDown size={12} className="sm:w-4 sm:h-4" strokeWidth={3} />
                    </div>
                 </div>
                 <h3 className="text-[13px] sm:text-2xl font-bold text-surface-900 dark:text-white tracking-tight truncate">{formatCurrency(totalExpense, settings.currency).replace(/\.\d+$/, '')}</h3>
                 <p className="text-[9px] sm:text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-0.5 sm:mt-2">
                    {timeframeTransactions.filter(t => t.type === 'expense').length} Txns
                 </p>
              </div>
           </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:gap-6 card-professional p-4 sm:p-6">
        <div className="flex flex-col md:flex-row gap-4 sm:gap-6 items-center justify-between">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-[250px] group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="  Search transactions..." 
                className="w-full bg-white dark:bg-surface-900 border-2 border-surface-300 dark:border-surface-600 rounded-xl pl-12 pr-4 h-11 text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary outline-none text-surface-900 dark:text-white transition-all placeholder:text-surface-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
            <button onClick={handleExportCSV} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-900/50 rounded-lg transition-colors whitespace-nowrap shadow-sm" title="Export CSV">
              <Download size={14} />
              <span className="text-[10px] uppercase font-bold tracking-wider">CSV</span>
            </button>
            <button 
              onClick={handleExportPDF} 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 dark:hover:bg-rose-900/50 rounded-lg transition-colors whitespace-nowrap shadow-sm cursor-pointer" 
              title="Export PDF"
              aria-label="Export PDF"
            >
              <FileDown size={14} />
              <span className="text-[10px] uppercase font-bold tracking-wider">PDF</span>
            </button>
            <label className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800 dark:hover:bg-blue-900/50 rounded-lg transition-colors whitespace-nowrap shadow-sm cursor-pointer" title="Import CSV">
              <Upload size={14} />
              <span className="text-[10px] uppercase font-bold tracking-wider">Import</span>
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
                      ? "bg-slate-800 dark:bg-slate-700 text-white shadow-sm font-black" 
                      : "text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200 hover:bg-surface-200/50 dark:hover:bg-surface-800/50"
                  )}
                >
                  All Types
                </button>
                 <button 
                  onClick={() => setFilterType('income')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 select-none whitespace-nowrap shrink-0",
                    filterType === 'income' 
                      ? "bg-emerald-600 text-white font-black shadow-sm" 
                      : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", filterType === 'income' ? "bg-white" : "bg-emerald-500")} />
                  Income
                </button>
                <button 
                  onClick={() => setFilterType('expense')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 select-none whitespace-nowrap shrink-0",
                    filterType === 'expense' 
                      ? "bg-rose-600 text-white font-black shadow-sm" 
                      : "bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", filterType === 'expense' ? "bg-white" : "bg-rose-500")} />
                  Expense
                </button>
                <button 
                  onClick={() => setFilterType('cash')} 
                  className={cn(
                    "flex-1 lg:flex-initial px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 select-none whitespace-nowrap shrink-0",
                    filterType === 'cash' 
                      ? "bg-blue-600 text-white font-black shadow-sm" 
                      : "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", filterType === 'cash' ? "bg-white" : "bg-blue-500")} />
                  Cash
                </button>
              </div>

              {/* standard/minimize view button together with Month/Year selectors on its right side in a single row with 3 columns */}
              <div id="density-and-date-filters" className="grid grid-cols-3 gap-1.5 w-full lg:w-[420px] shrink-0 font-sans">
                {/* View Density Toggle Button */}
                <button 
                  onClick={() => setIsCompactView(!isCompactView)}
                  className="w-full flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 xs:px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[9px] xs:text-[10px] font-black uppercase tracking-wider transition-all select-none whitespace-nowrap active:scale-95 shadow-sm cursor-pointer border border-slate-700"
                  title={isCompactView ? "Switch to Grid View" : "Switch to List View"}
                >
                  {isCompactView ? <LayoutList size={10} strokeWidth={2.5} className="text-white" /> : <Grid size={10} strokeWidth={2.5} className="text-white" />}
                  <span>{isCompactView ? "List" : "Grid"}</span>
                </button>
 
                {/* Month Dropdown Select Input Column */}
                <div className="relative w-full">
                  <select 
                    className="w-full bg-slate-800 hover:bg-slate-900 border border-slate-700 text-white text-[9px] xs:text-[10px] font-black uppercase tracking-wider rounded-lg px-1.5 xs:px-2 py-1.5 outline-none focus:ring-1 focus:ring-slate-500 appearance-none pr-5 cursor-pointer shadow-sm text-center"
                    value={filterMonthOnly}
                    onChange={(e) => setFilterMonthOnly(e.target.value)}
                  >
                    {filterYear === 'all' ? (
                      <>
                        <option value="all" className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">All Months</option>
                        {previousMonthsFull.map(m => {
                          const dateObj = new Date(m + "-15");
                          const label = `${dateObj.toLocaleDateString(undefined, { month: 'short' })} '${m.slice(2, 4)}`;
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
                          {m.value === 'all' ? m.label : `${m.label} '${filterYear.slice(-2)}`}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={10} strokeWidth={2.5} />
                </div>
 
                {/* Year Dropdown Select Input Column */}
                <div className="relative w-full">
                  <select 
                    className="w-full bg-slate-800 hover:bg-slate-900 border border-slate-700 text-white text-[9px] xs:text-[10px] font-black uppercase tracking-wider rounded-lg px-1.5 xs:px-2 py-1.5 outline-none focus:ring-1 focus:ring-slate-500 appearance-none pr-5 cursor-pointer shadow-sm text-center"
                    value={filterYear}
                    onChange={(e) => {
                      setFilterYear(e.target.value);
                      setFilterMonthOnly('all');
                    }}
                  >
                    <option value={currentYearStr} className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">Year {currentYearStr}</option>
                    <option value="all" className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">PRE YEAR</option>
                    {availableYears.filter(year => year !== currentYearStr).map(year => (
                      <option key={year} value={year} className="bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white">
                        Year {year}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={10} strokeWidth={2.5} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transaction List */}
      <div className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-5",
        isCompactView && "md:grid-cols-1 lg:grid-cols-1 gap-2"
      )}>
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

        {filteredTransactions.length === 0 && (
          <div className="col-span-full card-professional py-20 text-center border-dashed border-2 border-surface-200 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-900/50">
             <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-white dark:bg-surface-800 rounded-2xl flex items-center justify-center shadow-sm">
                   <ReceiptText size={32} className="text-surface-400 dark:text-surface-500" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-bold text-surface-900 dark:text-surface-50 text-lg tracking-tight">No Transactions Found</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 max-w-sm mx-auto leading-relaxed">Adjust your filters or add a new record to get started.</p>
                </div>
             </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <TransactionModal 
            onClose={() => setIsModalOpen(false)} 
            transaction={editingTransaction}
          />
        )}
      </AnimatePresence>
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Transactions"
        message={`Are you sure you want to delete ${selectedIds.length} selected transaction${selectedIds.length !== 1 ? 's' : ''}? This action cannot be undone.`}
        onConfirm={confirmBulkDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
      />
    </div>
  );
}

const TransactionCard = React.memo(function TransactionCard({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete, isCompact }: any) {
  const category = categories.find((c: any) => c.name === t.category);
  const member = settings.members.find((m: any) => m.id === t.memberId);
  const taxRate = settings.taxRates?.find((r: any) => r.id === t.taxRateId);

  if (isCompact) {
    return (
      <div 
        onClick={onEdit}
        className={cn(
        "group p-3 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex items-center justify-between gap-3 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden",
        isSelected ? "border-primary/50 dark:border-primary/50 ring-1 ring-primary/20 bg-primary/5 dark:bg-primary/10" : ""
      )}>
        {isSelected && (
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
        )}
        
        {/* Left: Indicator icon */}
        <div className="flex items-center gap-3 shrink-0">
          <button 
            onClick={(e) => { e.stopPropagation(); onSelect(e); }}
            className={cn(
              "p-1 rounded-md text-surface-400 hover:text-surface-900 dark:hover:text-surface-100 transition-colors z-10",
              isSelected && "text-primary"
            )}
          >
            {isSelected ? <CheckSquare size={18} strokeWidth={2.5} /> : <Square size={18} />}
          </button>
          
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm" 
            style={{ backgroundColor: category?.color || '#94a3b8' }}
          >
            <ReceiptText size={18} strokeWidth={2} />
          </div>
        </div>

        {/* Center Name/Date and truncated description */}
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-surface-900 dark:text-surface-50 leading-none text-sm">{t.category}</span>
            <span className="text-[10px] font-semibold text-surface-400 dark:text-surface-500 tabular-nums leading-none bg-surface-100 dark:bg-surface-800 px-1.5 py-0.5 rounded">
              {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
            </span>
          </div>
          <p className="text-xs text-surface-500 dark:text-surface-400 truncate mt-1.5 leading-none">
            {t.notes || <span className="opacity-40 italic">No description</span>}
          </p>
        </div>

        {/* Right Info: Amount & Author and Quick actions */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          <p className={cn(
            "text-sm font-bold tabular-nums tracking-tight leading-none",
            t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : t.type === 'cash' ? 'text-blue-600 dark:text-blue-400' : 'text-surface-900 dark:text-surface-50'
          )}>
            {t.type === 'income' || t.type === 'cash' ? '+' : '-'}{formatCurrency(t.amount, settings.currency)}
          </p>
          <div className="flex items-center gap-1.5 mt-1 opacity-80 group-hover:opacity-100 transition-opacity">
            <div 
              className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shadow-sm shrink-0 uppercase" 
              style={{ backgroundColor: member?.color || '#3b82f6' }}
              title={member?.name}
            >
              {member?.name ? member.name[0] : 'S'}
            </div>
            <span className="text-[9px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider">{member?.name?.split(' ')[0]}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      onClick={onEdit}
      className={cn(
      "group p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 shadow-sm rounded-3xl cursor-pointer relative overflow-hidden",
      isSelected ? "border-primary/50 dark:border-primary/50 ring-1 ring-primary/20 bg-primary/5 dark:bg-primary/10" : ""
    )}>
       {isSelected && (
         <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary" />
       )}
       <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: category?.color || '#94a3b8' }}>
                <ReceiptText size={22} strokeWidth={2} />
             </div>
             <div>
                <h4 className="font-bold text-surface-900 dark:text-surface-50 text-sm leading-tight">{t.category}</h4>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs font-semibold text-surface-500 dark:text-surface-400 bg-surface-100 dark:bg-surface-800/50 px-2 py-0.5 rounded-md">
                    {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  {taxRate && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase rounded-md border border-blue-200 dark:border-blue-800/30">
                      <Percent size={10} strokeWidth={3} /> {taxRate.name}
                    </span>
                  )}
                </div>
             </div>
          </div>
          <div className="text-right">
             <p className={cn(
                "text-lg font-black tabular-nums tracking-tight leading-none",
                t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : t.type === 'cash' ? 'text-blue-600 dark:text-blue-400' : 'text-surface-900 dark:text-surface-50'
              )}>
               {t.type === 'income' || t.type === 'cash' ? '+' : '-'}{formatCurrency(t.amount, settings.currency)}
             </p>
             {t.taxAmount > 0 && (
                <p className="text-[10px] font-bold text-surface-400 dark:text-surface-500 tabular-nums mt-1.5 leading-none">
                  Inc. {formatCurrency(t.taxAmount, settings.currency)} tax
                </p>
             )}
              <div className="flex items-center justify-end gap-1.5 mt-2 opacity-80 group-hover:opacity-100 transition-opacity">
                 <div className="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-bold text-white shadow-sm shrink-0 uppercase" style={{ backgroundColor: member?.color || '#3b82f6' }}>
                   {member?.name[0]}
                 </div>
                 <span className="text-[10px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider">{member?.name?.split(' ')[0]}</span>
              </div>
          </div>
       </div>

      <div className="bg-surface-50 dark:bg-surface-950/40 p-3 rounded-xl mb-3 border border-surface-100 dark:border-surface-800">
        <p className="text-xs text-surface-600 dark:text-surface-300 font-medium leading-relaxed">
          {t.notes || <span className="opacity-40 italic font-normal">No description</span>}
        </p>
      </div>

       <div className="flex items-center justify-between pt-3 border-t border-surface-100 dark:border-surface-800">
          <button 
            onClick={(e) => { e.stopPropagation(); onSelect(e); }}
            className={cn(
              "flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest transition-all px-2 py-1 -ml-2 rounded-lg",
              isSelected ? "text-primary hover:bg-primary/10" : "text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800"
            )}
          >
            {isSelected ? <CheckSquare size={16} strokeWidth={2.5} /> : <Square size={16} />}
            {isSelected ? 'Selected' : 'Select'}
          </button>
       </div>
    </div>
  );
});


