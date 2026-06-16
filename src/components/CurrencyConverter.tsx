import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { CurrencyService } from '../services/currencyService';
import { 
  ArrowRightLeft, 
  RefreshCcw, 
  TrendingUp, 
  TrendingDown, 
  Globe,
  Clock,
  ChevronDown,
  Search,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { getCurrencyInfo } from '../lib/currencies';

export function CurrencyConverter() {
  const { exchangeRates, updateExchangeRates, settings } = useApp();
  const [amount, setAmount] = useState<string>('1');
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('BDT');
  const [isLoading, setIsLoading] = useState(false);
  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [isFromOpen, setIsFromOpen] = useState(false);
  const [isToOpen, setIsToOpen] = useState(false);

  useEffect(() => {
    if (CurrencyService.shouldRefresh(exchangeRates)) {
      handleRefresh();
    }
  }, []);

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const rates = await CurrencyService.fetchRates();
      updateExchangeRates(rates);
    } catch (error) {
      console.error("Manual refresh failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const ratesMap = useMemo(() => {
    const map: Record<string, number> = {};
    exchangeRates?.forEach(r => {
      map[r.code] = r.rate;
    });
    return map;
  }, [exchangeRates]);

  const convertedAmount = useMemo(() => {
    const num = parseFloat(amount);
    if (isNaN(num) || !ratesMap[fromCurrency] || !ratesMap[toCurrency]) return 0;
    
    // Convert fromCurrency to USD (base), then USD to toCurrency
    const usdAmount = num / ratesMap[fromCurrency];
    return usdAmount * ratesMap[toCurrency];
  }, [amount, fromCurrency, toCurrency, ratesMap]);

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const filteredRates = (search: string) => {
    if (!exchangeRates) return [];
    return exchangeRates.filter(r => {
      const info = getCurrencyInfo(r.code);
      const searchLower = search.toLowerCase();
      return r.code.toLowerCase().includes(searchLower) || 
             info.name.toLowerCase().includes(searchLower);
    }).slice(0, 50);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-3 pb-36 sm:pb-40 md:pb-12 p-3 font-sans relative">
      {/* Subtle Premium Background Ambient Blur */}
      <div className="absolute top-0 left-1/3 w-80 h-80 bg-primary/5 dark:bg-primary/2 rounded-full blur-[90px] pointer-events-none -z-10" />

      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-1">
        <div className="space-y-0.5 animate-fadeIn">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 rounded-full border border-primary/20">
            <Globe size={11} className="text-primary animate-spin-slow" />
            <span className="text-[8px] font-black uppercase tracking-widest text-primary">Global Markets Data</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-surface-900 tracking-tighter">Currency Conversion</h2>
          <div className="flex items-center gap-2 text-surface-500">
            <p className="text-[11px] font-bold text-surface-500">Conversion 160+ currencies.</p>
            {exchangeRates && exchangeRates.length > 0 && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 bg-surface-100 dark:bg-surface-800 rounded-md border border-surface-200/20">
                <Clock size={9} />
                <span className="text-[7.5px] font-black uppercase">Updated: {new Date(exchangeRates[0].lastUpdated).toLocaleTimeString()}</span>
              </div>
            )}
          </div>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={isLoading}
          className={cn(
            "btn-secondary h-8 px-3.5 rounded-xl w-full md:w-auto text-[10px] font-black uppercase tracking-wider",
            isLoading && "animate-pulse"
          )}
        >
          <RefreshCcw size={11} className={cn(isLoading && "animate-spin")} />
          {isLoading ? "Syncing..." : "Refresh rates"}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-3">
        {/* Main Converter Card */}
        <div className="lg:col-span-2 p-4 sm:p-5 space-y-3.5 bg-gradient-to-b from-white to-surface-50/60 dark:from-[#131920] dark:to-[#0d1217] border border-surface-200/80 dark:border-surface-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_15px_45px_rgb(0,0,0,0.3)] rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 rounded-full blur-2xl -mr-24 -mt-24 pointer-events-none" />
          
           <div className="relative space-y-4">
            {/* From Input - Premium Box */}
            <div className="p-4 sm:p-5 bg-white dark:bg-[#111622] border-2 border-slate-200/90 dark:border-[#212f45]/90 rounded-2xl transition-all focus-within:ring-4 focus-within:ring-primary/10 focus-within:border-primary shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <div className="flex items-center justify-between mb-2.5 gap-2">
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Amount to Send
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 max-w-[150px] truncate bg-slate-100/90 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                  {getCurrencyInfo(fromCurrency).name}
                </span>
              </div>
              
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center flex-1 min-w-0 bg-slate-50 dark:bg-slate-900/45 px-3 py-2 rounded-xl border border-slate-150 dark:border-slate-800">
                  <span className="text-xl sm:text-2xl font-black text-primary dark:text-blue-400 mr-2 select-none">
                    {getCurrencyInfo(fromCurrency).symbol}
                  </span>
                  <input 
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-transparent border-none p-0 text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white outline-none focus:ring-0 placeholder:text-slate-350 dark:placeholder:text-slate-600 min-w-0"
                    placeholder="0.00"
                  />
                </div>
                
                <div className="relative shrink-0">
                  <button 
                    onClick={() => {
                      setIsFromOpen(!isFromOpen);
                      setIsToOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-[#1b212c] border-2 border-slate-300/80 dark:border-[#2a3648] rounded-xl text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50 hover:border-primary dark:hover:border-primary/80 flex items-center justify-between transition-all cursor-pointer shadow-sm active:scale-95 min-w-[110px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg leading-none select-none">{getCurrencyInfo(fromCurrency).flag}</span>
                      <span className="tracking-wider uppercase">{fromCurrency}</span>
                    </div>
                    <ChevronDown size={14} className={cn("text-slate-700 dark:text-slate-400 transition-transform", isFromOpen && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {isFromOpen && (
                      <motion.div 
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        className="absolute z-50 mt-2 w-72 right-0 bg-white dark:bg-[#1a212b] border-2 border-slate-300 dark:border-[#2d3b4f] rounded-2xl shadow-xl overflow-hidden p-3"
                      >
                        <div className="relative mb-2.5">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none" />
                          <input 
                            type="text"
                            placeholder="Search by code or country..."
                            value={searchFrom}
                            onChange={(e) => setSearchFrom(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#11151a] border-2 border-slate-200 dark:border-[#243144] rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none placeholder-slate-450 dark:placeholder-slate-500"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto custom-scrollbar space-y-1">
                          {filteredRates(searchFrom).map(r => {
                            const info = getCurrencyInfo(r.code);
                            const isCurrentlySelected = fromCurrency === r.code;
                            return (
                              <button
                                key={r.code}
                                onClick={() => {
                                  setFromCurrency(r.code);
                                  setIsFromOpen(false);
                                  setSearchFrom('');
                                  if (toCurrency === r.code) {
                                    setToCurrency(fromCurrency);
                                  }
                                }}
                                className={cn(
                                  "w-full px-3 py-2.5 text-left rounded-xl text-xs transition-all flex items-center justify-between cursor-pointer select-none border",
                                  isCurrentlySelected 
                                    ? "bg-primary text-white border-primary font-black shadow-md"
                                    : "text-slate-800 dark:text-slate-200 border-transparent hover:bg-slate-100 dark:hover:bg-[#222c3b] hover:border-slate-250 dark:hover:border-slate-800"
                                )}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="text-xl leading-none">{info.flag}</span>
                                  <div className="flex flex-col text-left leading-none">
                                    <span className="uppercase font-bold tracking-tight text-xs">{r.code}</span>
                                    <span className={cn("text-[10px] truncate max-w-[130px] font-medium mt-1", isCurrentlySelected ? "text-white/80" : "text-slate-500 dark:text-slate-400")}>
                                      {info.name}
                                    </span>
                                  </div>
                                </div>
                                <span className={cn("text-[11px] font-mono font-bold", isCurrentlySelected ? "text-white/90" : "text-slate-700 dark:text-slate-300")}>{info.symbol}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Source Quick Selection List */}
              <div className="mt-3.5 pt-3.5 border-t border-slate-150 dark:border-slate-850">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    Quick Select:
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full custom-scrollbar scrollbar-none">
                    {['USD', 'EUR', 'GBP', 'BDT', 'INR', 'AUD', 'CAD', 'JPY', 'SGD', 'AED'].map(code => {
                      const info = getCurrencyInfo(code);
                      const isSelected = fromCurrency === code;
                      return (
                        <button
                          key={`quick-src-${code}`}
                          onClick={() => {
                            setFromCurrency(code);
                            if (toCurrency === code) {
                              setToCurrency(fromCurrency);
                            }
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap border active:scale-95",
                            isSelected
                              ? "bg-primary text-white border-primary shadow-sm"
                              : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/60 text-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                          )}
                        >
                          <span>{code}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
 
            {/* Swap Divider */}
            <div className="relative flex items-center justify-center py-1">
              <div className="absolute w-full h-[1.5px] bg-gradient-to-r from-transparent via-slate-250 dark:via-slate-800/80 to-transparent" />
              <button 
                onClick={handleSwap}
                className="relative z-10 w-11 h-11 bg-primary hover:bg-primary/95 text-white rounded-full flex items-center justify-center shadow-md hover:scale-110 active:scale-90 transition-all cursor-pointer border-3 border-white dark:border-[#0d1217]"
                title="Swap currencies"
              >
                <ArrowRightLeft size={16} />
              </button>
            </div>
 
            {/* To Section */}
            <div className="p-4 sm:p-5 bg-white dark:bg-[#111622] border-2 border-slate-200/90 dark:border-[#212f45]/90 rounded-2xl transition-all focus-within:ring-4 focus-within:ring-primary/10 focus-within:border-primary shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <div className="flex items-center justify-between mb-2.5 gap-2">
                <span className="text-[11px] sm:text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Converted Result
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 max-w-[150px] truncate bg-slate-100/90 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                  {getCurrencyInfo(toCurrency).name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center flex-1 min-w-0 bg-slate-50 dark:bg-slate-900/45 px-3 py-2 rounded-xl border border-slate-150 dark:border-slate-800">
                  <span className="text-xl sm:text-2xl font-black text-slate-700 dark:text-slate-300 mr-2 select-none">
                    {getCurrencyInfo(toCurrency).symbol}
                  </span>
                  <p className="w-full text-xl sm:text-2xl md:text-3xl font-black text-primary dark:text-blue-400 tracking-tight tabular-nums truncate">
                    {convertedAmount.toLocaleString(undefined, { 
                      minimumFractionDigits: 2, 
                      maximumFractionDigits: 4 
                    })}
                  </p>
                </div>
                
                <div className="relative shrink-0">
                  <button 
                    onClick={() => {
                      setIsToOpen(true);
                      setIsFromOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-[#1b212c] border-2 border-slate-300/80 dark:border-[#2a3648] rounded-xl text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50 hover:border-primary dark:hover:border-primary/80 flex items-center justify-between transition-all cursor-pointer shadow-sm active:scale-95 min-w-[110px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg leading-none select-none">{getCurrencyInfo(toCurrency).flag}</span>
                      <span className="tracking-wider uppercase">{toCurrency}</span>
                    </div>
                    <ChevronDown size={14} className={cn("text-slate-700 dark:text-slate-400 transition-transform", isToOpen && "rotate-180")} />
                  </button>
                </div>
              </div>

              {/* Target Quick Selection List */}
              <div className="mt-3.5 pt-3.5 border-t border-slate-150 dark:border-slate-850">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    Quick Select:
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full custom-scrollbar scrollbar-none">
                    {['USD', 'EUR', 'GBP', 'BDT', 'INR', 'AUD', 'CAD', 'JPY', 'SGD', 'AED'].map(code => {
                      const isSelected = toCurrency === code;
                      return (
                        <button
                          key={`quick-tgt-${code}`}
                          onClick={() => {
                            setToCurrency(code);
                            if (fromCurrency === code) {
                              setFromCurrency(toCurrency);
                            }
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap border active:scale-95",
                            isSelected
                              ? "bg-primary text-white border-primary shadow-sm"
                              : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/60 text-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                          )}
                        >
                          <span>{code}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Side Stats / Info */}
        <div className="space-y-4">
           <div className="p-4 sm:p-5 bg-white dark:bg-[#111622] border-2 border-slate-200/90 dark:border-[#212f45]/90 shadow-[0_2px_12px_rgba(0,0,0,0.02)] rounded-2xl space-y-3.5 overflow-hidden relative transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none" />
              <div className="flex items-center justify-between relative">
                <div className="space-y-0.5">
                  <h4 className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Market Ticker</h4>
                  <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">Live Index</p>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-success/10 border-2 border-success/30 rounded-full">
                  <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
                  <span className="text-[9px] sm:text-[10px] font-black text-success uppercase tracking-wider">Active</span>
                </div>
              </div>
              
              <div className="space-y-2 relative">
                {ratesMap['BDT'] && (
                  <div className="flex items-center justify-between p-3 px-3.5 bg-slate-50/80 dark:bg-slate-900/65 rounded-xl border-2 border-slate-150/90 dark:border-slate-800 hover:border-slate-250 dark:hover:border-slate-700 transition-colors">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-success/10 flex items-center justify-center text-success border border-success/20">
                          <TrendingUp size={12} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-350">USD / BDT</span>
                    </div>
                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight font-mono">{ratesMap['BDT'].toFixed(2)}</span>
                  </div>
                )}
                {ratesMap['EUR'] && (
                  <div className="flex items-center justify-between p-3 px-3.5 bg-slate-50/80 dark:bg-slate-900/65 rounded-xl border-2 border-slate-150/90 dark:border-slate-800 hover:border-slate-250 dark:hover:border-slate-700 transition-colors">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                          <TrendingUp size={12} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-350">EUR / USD</span>
                    </div>
                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight font-mono">{(1 / ratesMap['EUR']).toFixed(4)}</span>
                  </div>
                )}
                {ratesMap['GBP'] && (
                  <div className="flex items-center justify-between p-3 px-3.5 bg-slate-50/80 dark:bg-slate-900/65 rounded-xl border-2 border-slate-150/90 dark:border-slate-800 hover:border-slate-250 dark:hover:border-slate-700 transition-colors">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-danger/10 flex items-center justify-center text-danger border border-danger/20">
                          <TrendingDown size={12} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-350">GBP / USD</span>
                    </div>
                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight font-mono">{(1 / ratesMap['GBP']).toFixed(4)}</span>
                  </div>
                )}
              </div>
           </div>

           <div className="p-4 sm:p-5 bg-white dark:bg-[#111622] border-2 border-slate-200/90 dark:border-[#212f45]/90 shadow-[0_2px_12px_rgba(0,0,0,0.02)] rounded-2xl space-y-3">
              <div className="space-y-0.5">
                 <h4 className="text-[10px] sm:text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">Base Rate Analysis</h4>
                 <p className="text-xs sm:text-sm font-bold text-slate-755 dark:text-slate-250">1 {fromCurrency} equals</p>
              </div>
              <div className="pb-3 text-slate-950 dark:text-white border-b-2 border-slate-100 dark:border-slate-800/80 flex items-baseline gap-2.5">
                 <span className="text-2xl sm:text-3xl font-black text-primary dark:text-blue-400 tracking-tight">
                   {(ratesMap[toCurrency] / ratesMap[fromCurrency]).toFixed(4)}
                 </span>
                 <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-350 uppercase tracking-wider">{toCurrency}</span>
              </div>
              <div className="space-y-1">
                 <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-455 leading-relaxed uppercase tracking-wider">
                   Rates derived from premium global benchmarks. Interbank margins may apply.
                 </p>
              </div>
           </div>
        </div>
      </div>

      <AnimatePresence>
        {isToOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsToOpen(false);
                setSearchTo('');
              }}
              className="absolute inset-0 cursor-default"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative bg-white dark:bg-[#111622] rounded-3xl w-full max-w-lg shadow-2xl flex flex-col h-[75vh] border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/85">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white leading-none">
                      Select Target Currency
                    </h3>
                    <p className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 mt-1.5 font-sans">
                      Choose currency code or search by country
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setIsToOpen(false);
                      setSearchTo('');
                    }} 
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Larger search bar inside the modal */}
                <div className="relative">
                  <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
                  <input 
                    type="text"
                    placeholder="Search by currency code or country name..."
                    value={searchTo}
                    onChange={(e) => setSearchTo(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-[#1a212b] border-2 border-slate-150 dark:border-slate-800 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none placeholder-slate-400 dark:placeholder-slate-500 transition-all font-sans"
                    autoFocus
                  />
                </div>
              </div>

              {/* List & Scrollable Area */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
                {/* Popular currencies quick filtering/select inside modal */}
                <div>
                  <h4 className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider mb-2 font-sans">
                    Popular Currencies
                  </h4>
                  <div className="grid grid-cols-4 gap-2">
                    {['USD', 'EUR', 'GBP', 'BDT', 'INR', 'AUD', 'CAD', 'JPY'].map(code => {
                      const isSelected = toCurrency === code;
                      return (
                        <button
                          key={`modal-quick-${code}`}
                          onClick={() => {
                            setToCurrency(code);
                            setIsToOpen(false);
                            setSearchTo('');
                            if (fromCurrency === code) {
                              setFromCurrency(toCurrency);
                            }
                          }}
                          className={cn(
                            "py-2 px-1 text-center rounded-xl text-xs font-black border transition-all active:scale-95 cursor-pointer font-sans",
                            isSelected
                              ? "bg-primary text-white border-primary shadow-md"
                              : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                          )}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic List */}
                <div className="space-y-1.5 font-sans">
                  <h4 className="text-[11px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider mb-2">
                    All Available Currencies ({filteredRates(searchTo).length})
                  </h4>
                  {filteredRates(searchTo).length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">
                      No matching currencies found. Try searching for a different name.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {filteredRates(searchTo).map(r => {
                        const info = getCurrencyInfo(r.code);
                        const isCurrentlySelected = toCurrency === r.code;
                        return (
                          <button
                            key={`modal-list-${r.code}`}
                            onClick={() => {
                              setToCurrency(r.code);
                              setIsToOpen(false);
                              setSearchTo('');
                              if (fromCurrency === r.code) {
                                setFromCurrency(toCurrency);
                              }
                            }}
                            className={cn(
                              "w-full px-4 py-3 text-left rounded-2xl text-xs transition-all flex items-center justify-between cursor-pointer select-none border-2",
                              isCurrentlySelected 
                                ? "bg-primary/5 text-primary border-primary font-black animate-scaleIn"
                                : "text-slate-800 dark:text-slate-200 border-transparent hover:bg-slate-50 dark:hover:bg-[#1a212b] hover:border-slate-250 dark:hover:border-slate-800"
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-2xl leading-none select-none">{info.flag}</span>
                              <div className="flex flex-col text-left justify-center">
                                <span className="uppercase font-extrabold tracking-tight text-xs leading-none">
                                  {r.code}
                                </span>
                                <span className={cn("text-[10px] truncate max-w-[130px] font-bold mt-1", isCurrentlySelected ? "text-primary/95" : "text-slate-400 dark:text-slate-500")}>
                                  {info.name}
                                </span>
                              </div>
                            </div>
                            <span className={cn("text-xs font-mono font-black border px-2 py-0.5 rounded-lg", isCurrentlySelected ? "border-primary/20 bg-primary/10 text-primary" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400")}>
                              {info.symbol}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
