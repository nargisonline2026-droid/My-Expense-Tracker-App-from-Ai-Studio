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
    <div className="max-w-4xl mx-auto space-y-4 md:space-y-6 pb-12 p-3 font-sans">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full border border-primary/20">
            <Globe size={14} className="text-primary" />
            <span className="text-[10px] font-black uppercase tracking-widest text-primary">Global Markets Data</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-black text-surface-900 tracking-tighter">Currency Intelligence</h2>
          <div className="flex items-center gap-4 text-surface-500">
            <p className="text-xs md:text-sm font-medium">Precision conversion across 160+ currencies.</p>
            {exchangeRates && exchangeRates.length > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-surface-100 rounded-lg">
                <Clock size={12} />
                <span className="text-[9px] font-black uppercase">Updated: {new Date(exchangeRates[0].lastUpdated).toLocaleTimeString()}</span>
              </div>
            )}
          </div>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={isLoading}
          className={cn(
            "btn-secondary h-11 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl w-full md:w-auto",
            isLoading && "animate-pulse"
          )}
        >
          <RefreshCcw size={16} className={cn(isLoading && "animate-spin")} />
          {isLoading ? "Syncing Rates..." : "Refresh rates"}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Converter Card */}
        <div className="lg:col-span-2 card-professional p-4 sm:p-6 md:p-10 space-y-4 sm:space-y-6 md:space-y-8 bg-white relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 transition-colors group-hover:bg-primary/10" />
          
          <div className="relative space-y-4 sm:space-y-6 md:space-y-8">
            {/* From Input */}
            <div className="space-y-6">
              <label className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] px-2 flex justify-between">
                <span>Payment Amount</span>
                <span>Source Currency</span>
              </label>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-6 flex items-center text-surface-400 pointer-events-none">
                    <span className="font-black text-lg">{getCurrencyInfo(fromCurrency).symbol}</span>
                  </div>
                  <input 
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-14 pr-8 py-6 bg-surface-50 border-2 border-surface-100 rounded-3xl text-2xl font-black text-surface-900 focus:border-primary focus:bg-white focus:ring-0 transition-all placeholder:text-surface-300"
                    placeholder="0.00"
                  />
                </div>
                
                <div className="relative md:w-56">
                  <button 
                    onClick={() => setIsFromOpen(!isFromOpen)}
                    className="w-full px-6 py-6 bg-surface-50 border-2 border-surface-100 rounded-3xl text-xl font-black text-surface-900 hover:border-primary flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{getCurrencyInfo(fromCurrency).flag}</span>
                      <span>{fromCurrency}</span>
                    </div>
                    <ChevronDown size={20} className={cn("transition-transform", isFromOpen && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {isFromOpen && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute z-50 mt-4 w-64 right-0 bg-white border border-surface-200 rounded-[32px] shadow-2xl overflow-hidden p-3"
                      >
                        <div className="relative mb-3">
                          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
                          <input 
                            type="text"
                            placeholder="Find currency..."
                            value={searchFrom}
                            onChange={(e) => setSearchFrom(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-surface-50 border-none rounded-2xl text-xs font-bold focus:ring-0"
                          />
                        </div>
                        <div className="max-h-60 overflow-y-auto custom-scrollbar">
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
                                  "w-full px-4 py-3 text-left rounded-xl text-[10px] font-black transition-colors hover:bg-surface-50 flex items-center justify-between",
                                  fromCurrency === r.code ? "bg-primary text-white" : "text-surface-700"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{info.flag}</span>
                                  <span className="uppercase">{r.code}</span>
                                  <span className={cn("font-medium", fromCurrency === r.code ? "text-white/60" : "text-surface-400")}>{info.name}</span>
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
            <div className="relative flex items-center justify-center">
              <div className="absolute w-full h-px bg-surface-100" />
              <button 
                onClick={handleSwap}
                className="relative z-10 w-14 h-14 bg-surface-900 text-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all shadow-surface-900/20"
              >
                <ArrowRightLeft size={24} />
              </button>
            </div>

            {/* To Section */}
            <div className="space-y-6">
              <label className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] px-2 flex justify-between">
                <span>Converted Result</span>
                <span>Target Currency</span>
              </label>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 p-8 bg-primary/5 rounded-3xl border-2 border-primary/10 flex flex-col justify-center">
                  <p className="text-4xl font-black text-primary tracking-tighter tabular-nums">
                    {convertedAmount.toLocaleString(undefined, { 
                      minimumFractionDigits: 2, 
                      maximumFractionDigits: 4 
                    })}
                  </p>
                </div>
                
                <div className="relative md:w-56">
                  <button 
                    onClick={() => setIsToOpen(!isToOpen)}
                    className="w-full px-6 py-6 bg-surface-50 border-2 border-surface-100 rounded-3xl text-xl font-black text-surface-900 hover:border-primary flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{getCurrencyInfo(toCurrency).flag}</span>
                      <span>{toCurrency}</span>
                    </div>
                    <ChevronDown size={20} className={cn("transition-transform", isToOpen && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {isToOpen && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute z-50 mt-4 w-64 right-0 bg-white border border-surface-200 rounded-[32px] shadow-2xl overflow-hidden p-3"
                      >
                        <div className="relative mb-3">
                          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
                          <input 
                            type="text"
                            placeholder="Find currency..."
                            value={searchTo}
                            onChange={(e) => setSearchTo(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-surface-50 border-none rounded-2xl text-xs font-bold focus:ring-0"
                          />
                        </div>
                        <div className="max-h-60 overflow-y-auto custom-scrollbar">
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
                                  "w-full px-4 py-3 text-left rounded-xl text-[10px] font-black transition-colors hover:bg-surface-50 flex items-center justify-between",
                                  toCurrency === r.code ? "bg-primary text-white" : "text-surface-700"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{info.flag}</span>
                                  <span className="uppercase">{r.code}</span>
                                  <span className={cn("font-medium", fromCurrency === r.code ? "text-white/60" : "text-surface-400")}>{info.name}</span>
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
        <div className="space-y-4 sm:space-y-6">
           <div className="card-professional p-4 sm:p-6 md:p-8 bg-surface-900 text-white space-y-4 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-16 -mt-16" />
              <div className="space-y-1 relative">
                <h4 className="text-sm font-black uppercase tracking-widest text-white/50">Market Status</h4>
                <p className="text-2xl font-black">Stable Trend</p>
              </div>
              
              <div className="space-y-4 relative">
                {ratesMap['BDT'] && (
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-success/20 flex items-center justify-center text-success">
                          <TrendingUp size={16} />
                        </div>
                        <span className="text-xs font-bold uppercase">USD / BDT</span>
                    </div>
                    <span className="text-sm font-black">{ratesMap['BDT'].toFixed(2)}</span>
                  </div>
                )}
                {ratesMap['EUR'] && (
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary-light">
                          <TrendingUp size={16} />
                        </div>
                        <span className="text-xs font-bold uppercase">EUR / USD</span>
                    </div>
                    <span className="text-sm font-black">{(1 / ratesMap['EUR']).toFixed(4)}</span>
                  </div>
                )}
                {ratesMap['GBP'] && (
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-danger/20 flex items-center justify-center text-danger">
                          <TrendingDown size={16} />
                        </div>
                        <span className="text-xs font-bold uppercase">GBP / USD</span>
                    </div>
                    <span className="text-sm font-black">{(1 / ratesMap['GBP']).toFixed(4)}</span>
                  </div>
                )}
              </div>
           </div>

           <div className="card-professional p-8 space-y-6">
              <div className="space-y-1">
                 <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Base Rate Analysis</h4>
                 <p className="text-lg font-black text-surface-900">1 {fromCurrency} equals</p>
              </div>
              <div className="pb-4 border-b border-surface-100 flex items-baseline gap-2">
                 <span className="text-3xl font-black text-primary">
                   {(ratesMap[toCurrency] / ratesMap[fromCurrency]).toFixed(4)}
                 </span>
                 <span className="text-sm font-bold text-surface-400 uppercase">{toCurrency}</span>
              </div>
              <div className="space-y-2">
                 <p className="text-[10px] font-bold text-surface-400 leading-relaxed uppercase tracking-widest">
                   Rates are provided by public indices and may vary from bank-specific retail rates.
                 </p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
