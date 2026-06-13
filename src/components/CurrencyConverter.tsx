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
  Search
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
    <div className="max-w-4xl mx-auto space-y-4 md:space-y-5 pb-36 sm:pb-40 md:pb-12 p-3 font-sans">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-primary/10 rounded-full border border-primary/20">
            <Globe size={12} className="text-primary" />
            <span className="text-[9px] font-black uppercase tracking-widest text-primary">Global Markets Data</span>
          </div>
          <h2 className="text-2xl md:text-3.5xl font-black text-surface-900 tracking-tighter">Currency Conversion</h2>
          <div className="flex items-center gap-3 text-surface-500">
            <p className="text-xs font-semibold text-surface-500">Conversion 160+ currencies.</p>
            {exchangeRates && exchangeRates.length > 0 && (
              <div className="flex items-center gap-1 px-2 py-0.5 bg-surface-100 dark:bg-surface-800 rounded-lg">
                <Clock size={10} />
                <span className="text-[8px] font-black uppercase">Updated: {new Date(exchangeRates[0].lastUpdated).toLocaleTimeString()}</span>
              </div>
            )}
          </div>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={isLoading}
          className={cn(
            "btn-secondary h-10 px-4 rounded-xl w-full md:w-auto text-xs font-bold",
            isLoading && "animate-pulse"
          )}
        >
          <RefreshCcw size={14} className={cn(isLoading && "animate-spin")} />
          {isLoading ? "Syncing..." : "Refresh rates"}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Main Converter Card */}
        <div className="lg:col-span-2 card-professional p-3.5 sm:p-5 md:p-6 space-y-3 sm:space-y-4 md:space-y-5 bg-white relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 transition-colors group-hover:bg-primary/10 shadow-none pointer-events-none" />
          
          <div className="relative space-y-3 sm:space-y-4 md:space-y-5">
            {/* From Input */}
            <div className="space-y-2">
              <label className="text-[9px] font-black text-surface-400 uppercase tracking-[0.15em] px-1 flex justify-between">
                <span>Payment Amount</span>
                <span>Source Currency</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-4 flex items-center text-surface-400 pointer-events-none">
                    <span className="font-bold text-base">{getCurrencyInfo(fromCurrency).symbol}</span>
                  </div>
                  <input 
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-50 border border-surface-200 rounded-xl text-lg font-bold text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all placeholder:text-surface-300"
                    placeholder="0.00"
                  />
                </div>
                
                <div className="relative sm:w-44 shrink-0">
                  <button 
                    onClick={() => setIsFromOpen(!isFromOpen)}
                    className="w-full px-4 py-2.5 bg-surface-50 border border-surface-200 rounded-xl text-sm font-black text-surface-900 hover:border-primary flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{getCurrencyInfo(fromCurrency).flag}</span>
                      <span>{fromCurrency}</span>
                    </div>
                    <ChevronDown size={16} className={cn("transition-transform", isFromOpen && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {isFromOpen && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute z-50 mt-1.5 w-60 right-0 bg-white border border-surface-200 rounded-xl shadow-2xl overflow-hidden p-2.5"
                      >
                        <div className="relative mb-2">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
                          <input 
                            type="text"
                            placeholder="Find currency..."
                            value={searchFrom}
                            onChange={(e) => setSearchFrom(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-surface-50 border-none rounded-lg text-xs font-bold focus:ring-0"
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto custom-scrollbar">
                          {filteredRates(searchFrom).map(r => {
                            const info = getCurrencyInfo(r.code);
                            return (
                              <button
                                key={r.code}
                                onClick={() => {
                                  setFromCurrency(r.code);
                                  setIsFromOpen(false);
                                  setSearchFrom('');
                                }}
                                className={cn(
                                  "w-full px-3 py-2 text-left rounded-lg text-[10px] font-black transition-colors hover:bg-surface-50 flex items-center justify-between",
                                  fromCurrency === r.code ? "bg-primary text-white" : "text-surface-700"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-base">{info.flag}</span>
                                  <span className="uppercase">{r.code}</span>
                                  <span className={cn("font-medium text-[9px]", fromCurrency === r.code ? "text-white/60" : "text-surface-400")}>{info.name}</span>
                                </div>
                                <span>{info.symbol}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Swap Divider */}
            <div className="relative flex items-center justify-center py-0.5">
              <div className="absolute w-full h-px bg-surface-150" />
              <button 
                onClick={handleSwap}
                className="relative z-10 w-9 h-9 bg-primary hover:bg-[#156ecf] text-white rounded-full flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all shadow-primary/10 cursor-pointer"
              >
                <ArrowRightLeft size={14} />
              </button>
            </div>

            {/* To Section */}
            <div className="space-y-2">
              <label className="text-[9px] font-black text-surface-400 uppercase tracking-[0.15em] px-1 flex justify-between">
                <span>Converted Result</span>
                <span>Target Currency</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 p-2.5 px-4 bg-primary/5 rounded-xl border border-primary/10 flex flex-col justify-center min-h-[44px]">
                  <p className="text-lg font-black text-primary tracking-tight tabular-nums">
                    {convertedAmount.toLocaleString(undefined, { 
                      minimumFractionDigits: 2, 
                      maximumFractionDigits: 4 
                    })}
                  </p>
                </div>
                
                <div className="relative sm:w-44 shrink-0">
                  <button 
                    onClick={() => setIsToOpen(!isToOpen)}
                    className="w-full px-4 py-2.5 bg-surface-50 border border-surface-200 rounded-xl text-sm font-black text-surface-900 hover:border-primary flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{getCurrencyInfo(toCurrency).flag}</span>
                      <span>{toCurrency}</span>
                    </div>
                    <ChevronDown size={16} className={cn("transition-transform", isToOpen && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {isToOpen && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute z-50 mt-1.5 w-60 right-0 bg-white border border-surface-200 rounded-xl shadow-2xl overflow-hidden p-2.5"
                      >
                        <div className="relative mb-2">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
                          <input 
                            type="text"
                            placeholder="Find currency..."
                            value={searchTo}
                            onChange={(e) => setSearchTo(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-surface-50 border-none rounded-lg text-xs font-bold focus:ring-0"
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto custom-scrollbar">
                          {filteredRates(searchTo).map(r => {
                            const info = getCurrencyInfo(r.code);
                            return (
                              <button
                                key={r.code}
                                onClick={() => {
                                  setToCurrency(r.code);
                                  setIsToOpen(false);
                                  setSearchTo('');
                                }}
                                className={cn(
                                  "w-full px-3 py-2 text-left rounded-lg text-[10px] font-black transition-colors hover:bg-surface-50 flex items-center justify-between",
                                  toCurrency === r.code ? "bg-primary text-white" : "text-surface-700"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-base">{info.flag}</span>
                                  <span className="uppercase">{r.code}</span>
                                  <span className={cn("font-medium text-[9px]", toCurrency === r.code ? "text-white/60" : "text-surface-400")}>{info.name}</span>
                                </div>
                                <span>{info.symbol}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Side Stats / Info */}
        <div className="space-y-4">
           <div className="card-professional p-4 sm:p-5 bg-surface-900 text-white space-y-3 overflow-hidden relative border-none shadow-none">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none" />
              <div className="space-y-0.5 relative">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-white/50">Market Status</h4>
                <p className="text-xl font-black">Stable Trend</p>
              </div>
              
              <div className="space-y-2 relative">
                {ratesMap['BDT'] && (
                  <div className="flex items-center justify-between p-2.5 px-3 bg-white/5 rounded-xl">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-success/20 flex items-center justify-center text-success">
                          <TrendingUp size={14} />
                        </div>
                        <span className="text-[10px] font-bold uppercase">USD / BDT</span>
                    </div>
                    <span className="text-xs font-black">{ratesMap['BDT'].toFixed(2)}</span>
                  </div>
                )}
                {ratesMap['EUR'] && (
                  <div className="flex items-center justify-between p-2.5 px-3 bg-white/5 rounded-xl">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center text-primary-light">
                          <TrendingUp size={14} />
                        </div>
                        <span className="text-[10px] font-bold uppercase">EUR / USD</span>
                    </div>
                    <span className="text-xs font-black">{(1 / ratesMap['EUR']).toFixed(4)}</span>
                  </div>
                )}
                {ratesMap['GBP'] && (
                  <div className="flex items-center justify-between p-2.5 px-3 bg-white/5 rounded-xl">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-danger/20 flex items-center justify-center text-danger">
                          <TrendingDown size={14} />
                        </div>
                        <span className="text-[10px] font-bold uppercase">GBP / USD</span>
                    </div>
                    <span className="text-xs font-black">{(1 / ratesMap['GBP']).toFixed(4)}</span>
                  </div>
                )}
              </div>
           </div>

           <div className="card-professional p-4 sm:p-5 space-y-3 bg-white">
              <div className="space-y-0.5">
                 <h4 className="text-[9px] font-black text-surface-400 uppercase tracking-widest">Base Rate Analysis</h4>
                 <p className="text-sm font-black text-surface-900">1 {fromCurrency} equals</p>
              </div>
              <div className="pb-2 border-b border-surface-150 flex items-baseline gap-1.5">
                 <span className="text-2xl font-black text-primary">
                   {(ratesMap[toCurrency] / ratesMap[fromCurrency]).toFixed(4)}
                 </span>
                 <span className="text-xs font-bold text-surface-400 uppercase">{toCurrency}</span>
              </div>
              <div className="space-y-1">
                 <p className="text-[9px] font-bold text-surface-450 leading-relaxed uppercase tracking-widest">
                   Rates from public indices. Bank retail rates may vary.
                 </p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
