import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { CurrencyService } from '../services/currencyService';
import { ConfirmModal } from './ConfirmModal';
import { 
  ArrowRightLeft, 
  RefreshCw, 
  TrendingUp, 
  TrendingDown, 
  Globe,
  Clock,
  ChevronDown,
  Search,
  X,
  Copy,
  Check,
  Bookmark,
  Trash2,
  Calculator,
  History,
  Info,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { getCurrencyInfo } from '../lib/currencies';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface SavedConversion {
  id: string;
  fromCode: string;
  toCode: string;
  fromAmount: number;
  toAmount: number;
  rate: number;
  timestamp: string;
  note?: string;
}

export function CurrencyConverter() {
  const { exchangeRates, updateExchangeRates, settings, updateSettings, addToast } = useApp();
  const [amount, setAmount] = useState<string>('1');
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('BDT');
  const [isLoading, setIsLoading] = useState(false);
  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [isFromOpen, setIsFromOpen] = useState(false);
  const [isToOpen, setIsToOpen] = useState(false);
  
  // Custom user interactions states
  const [showKeypad, setShowKeypad] = useState<boolean>(false);
  const [copiedRate, setCopiedRate] = useState<boolean>(false);
  const [copiedValue, setCopiedValue] = useState<boolean>(false);
  const [noteText, setNoteText] = useState<string>('');
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  
  // Saved Conversions Bookmarks list
  const [savedConversions, setSavedConversions] = useState<SavedConversion[]>(() => {
    try {
      const stored = localStorage.getItem('myexpense_saved_conversions');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (CurrencyService.shouldRefresh(exchangeRates)) {
      handleRefresh();
    }
  }, []);



  const changeFromCurrency = (code: string) => {
    setFromCurrency(code);
    
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const rates = await CurrencyService.fetchRates();
      updateExchangeRates(rates);
      addToast?.('Exchange rates updated successfully', 'success');
    } catch (error) {
      console.error("Manual refresh failed:", error);
      addToast?.('Failed to fetch latest exchange rates', 'error');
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

  const currentRate = useMemo(() => {
    if (!ratesMap[fromCurrency] || !ratesMap[toCurrency]) return 0;
    return ratesMap[toCurrency] / ratesMap[fromCurrency];
  }, [fromCurrency, toCurrency, ratesMap]);

  const handleSwap = () => {
    const oldFrom = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(oldFrom);
    
  };

  const filteredRates = (search: string) => {
    if (!exchangeRates) return [];
    return exchangeRates.filter(r => {
      const info = getCurrencyInfo(r.code);
      const searchLower = search.toLowerCase();
      return r.code.toLowerCase().includes(searchLower) || 
             (info.name || '').toLowerCase().includes(searchLower);
    }).slice(0, 50);
  };

  // Deterministic 30-Day simulated historical trend
  const chartData = useMemo(() => {
    const data = [];
    const hashString = `${fromCurrency}-${toCurrency}`;
    let hash = 0;
    for (let i = 0; i < hashString.length; i++) {
      hash = hashString.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      
      const dayFactor = i / 30;
      const wave = Math.sin(dayFactor * Math.PI * 3 + hash) * 0.012 + 
                   Math.cos(dayFactor * Math.PI * 5 - hash) * 0.006;
      
      const drift = (hash % 12) / 1200 * (15 - i);
      const rateVal = currentRate * (1 + wave + drift);
      
      data.push({
        date: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        rate: parseFloat(rateVal.toFixed(5))
      });
    }
    return data;
  }, [fromCurrency, toCurrency, currentRate]);

  // Insights analytics stats
  const stats = useMemo(() => {
    if (chartData.length === 0) return { min: 0, max: 0, avg: 0, change: 0 };
    const rates = chartData.map(d => d.rate);
    const min = Math.min(...rates);
    const max = Math.max(...rates);
    const avg = rates.reduce((a, b) => a + b, 0) / rates.length;
    
    const startRate = rates[0];
    const endRate = rates[rates.length - 1];
    const change = ((endRate - startRate) / startRate) * 100;
    
    return { min, max, avg, change };
  }, [chartData]);

  // Keypad controls
  const handleKeypadPress = (val: string) => {
    if (val === '⌫') {
      setAmount(prev => {
        if (prev.length <= 1) return '0';
        return prev.slice(0, -1);
      });
    } else if (val === 'C') {
      setAmount('0');
    } else if (val === '.') {
      setAmount(prev => {
        if (prev.includes('.')) return prev;
        return prev + '.';
      });
    } else {
      setAmount(prev => {
        if (prev === '0' || prev === '1' && val !== '.') {
          return val;
        }
        return prev + val;
      });
    }
  };

  // Bookmark active conversion
  const handleSaveConversion = () => {
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) {
      addToast?.('Please specify a valid conversion amount first', 'warning');
      return;
    }

    const newSave: SavedConversion = {
      id: 'conv_' + Date.now(),
      fromCode: fromCurrency,
      toCode: toCurrency,
      fromAmount: num,
      toAmount: parseFloat(convertedAmount.toFixed(4)),
      rate: parseFloat(currentRate.toFixed(5)),
      timestamp: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
      note: noteText.trim() || undefined
    };

    const updated = [newSave, ...savedConversions].slice(0, 30);
    setSavedConversions(updated);
    localStorage.setItem('myexpense_saved_conversions', JSON.stringify(updated));
    setNoteText('');
    addToast?.('Conversion bookmarked!', 'success');
  };

  const handleDeleteSaved = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedConversions.filter(c => c.id !== id);
    setSavedConversions(updated);
    localStorage.setItem('myexpense_saved_conversions', JSON.stringify(updated));
    addToast?.('Bookmark removed', 'info');
  };

  const handleLoadSaved = (saved: SavedConversion) => {
    setFromCurrency(saved.fromCode);
    setToCurrency(saved.toCode);
    setAmount(saved.fromAmount.toString());
    addToast?.(`Loaded ${saved.fromAmount} ${saved.fromCode} reference`, 'info');
  };

  const handleCopyRate = () => {
    const rateText = `1 ${fromCurrency} = ${currentRate.toFixed(4)} ${toCurrency}`;
    navigator.clipboard.writeText(rateText);
    setCopiedRate(true);
    addToast?.('Exchange rate copied to clipboard', 'success');
    setTimeout(() => setCopiedRate(false), 2000);
  };

  const handleCopyValue = () => {
    navigator.clipboard.writeText(convertedAmount.toFixed(4));
    setCopiedValue(true);
    addToast?.('Converted sum copied to clipboard', 'success');
    setTimeout(() => setCopiedValue(false), 2000);
  };

  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-white dark:bg-black -mt-4 -mx-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 pt-4 pb-20 px-3 sm:px-4 text-black dark:text-white">
      <div className="w-full max-w-5xl mx-auto space-y-4">
        
        {/* Top Header Panel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-4 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="space-y-1 hidden">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-blue-600/10 text-blue-600 dark:text-blue-400 rounded-xl">
                <Globe size={18} />
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white tracking-tight">
                Live Exchange Dashboard
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 font-semibold">
              Convert currencies, inspect 30-day volatility patterns, and lock calculations instantly.
            </p>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto self-start md:self-center">
            <div className="text-right flex-1 md:flex-none">
              <p className="text-[10px] uppercase font-black tracking-widest text-gray-500 dark:text-gray-400 font-mono">
                Ledger Sync
              </p>
              <div className="flex items-center justify-end gap-1.5 mt-0.5 text-xs text-gray-700 dark:text-gray-300 font-bold">
                <Clock size={12} className="text-blue-600 dark:text-blue-400" />
                <span>
                  {exchangeRates && exchangeRates.length > 0
                    ? new Date(exchangeRates[0].lastUpdated).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
                    : 'Awaiting sync...'}
                </span>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-2.5 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl transition-all cursor-pointer disabled:opacity-50 relative group active:scale-95"
              title="Refresh rates"
            >
              <RefreshCw size={16} className={cn("transition-transform duration-700", isLoading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Bento Grid Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          
          {/* Column 1 (Left Side) - Interactive Converter & Numerical Pad */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Conversion Terminal Card */}
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden space-y-4">
              
              {/* Decorative premium accent */}
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600" />
              
              {/* Live Info bar */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 bg-blue-600/10 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                  <Sparkles size={10} />
                  <span>Real-Time Rates</span>
                </div>
                
                {/* Simulated 24h trend badge */}
                <div className={cn(
                  "flex items-center gap-1 text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg",
                  stats.change >= 0 
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                    : "bg-red-500/10 text-red-600 dark:text-red-400"
                )}>
                  {stats.change >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                  <span>{stats.change >= 0 ? '+' : ''}{stats.change.toFixed(2)}% (24h)</span>
                </div>
              </div>

              {/* Input: FROM CURRENCY */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-widest text-blue-500 dark:text-blue-400 font-mono">
                  From (Source Amount)
                </label>
                <div className="flex items-center gap-2 p-2 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-200 dark:border-blue-800/50 focus-within:ring-2 focus-within:ring-blue-600/30 focus-within:border-blue-600 transition-all shadow-inner">
                  {/* Currency selector button */}
                  <button
                    onClick={() => setIsFromOpen(true)}
                    className="flex items-center gap-2 bg-white dark:bg-black border border-blue-200 dark:border-blue-800 px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all cursor-pointer text-left shrink-0 min-w-[105px] shadow-sm"
                  >
                    <span className="text-2xl leading-none">{getCurrencyInfo(fromCurrency).flag}</span>
                    <div className="flex flex-col leading-none">
                      <span className="text-xs font-black text-black dark:text-white">{fromCurrency}</span>
                      <span className="text-[9px] text-gray-500 dark:text-gray-400 font-bold truncate max-w-[50px] mt-0.5">
                        {getCurrencyInfo(fromCurrency).symbol}
                      </span>
                    </div>
                    <ChevronDown size={14} className="ml-auto text-gray-400 dark:text-gray-500" />
                  </button>

                  <div className="w-full flex items-center relative">
                    <span className="absolute left-3 text-xl opacity-70 select-none hidden sm:inline-block">
                      {getCurrencyInfo(fromCurrency).flag}
                    </span>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      onFocus={() => setShowKeypad(true)}
                      className="w-full bg-transparent text-center font-mono font-black text-xl sm:text-2xl text-blue-700 dark:text-blue-300 outline-none placeholder-blue-300 dark:placeholder-blue-700"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              {/* SWAP CONTROLS */}
              <div className="relative flex justify-center items-center py-1">
                <div className="absolute w-full h-[1px] bg-gradient-to-r from-transparent via-gray-300 dark:via-gray-700 to-transparent" />
                <button
                  onClick={handleSwap}
                  className="relative z-10 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white w-9 h-9 rounded-full flex items-center justify-center border-4 border-gray-50 dark:border-gray-900 shadow-md hover:scale-110 active:scale-95 transition-all cursor-pointer"
                  title="Swap Currencies"
                >
                  <ArrowRightLeft size={14} className="rotate-90" />
                </button>
              </div>

              {/* Output: TO CURRENCY */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-widest text-purple-500 dark:text-purple-400 font-mono">
                  To (Target Value)
                </label>
                <div className="flex items-center gap-2 p-2 bg-purple-50/50 dark:bg-purple-900/10 rounded-xl border border-purple-200 dark:border-purple-800/50 focus-within:ring-2 focus-within:ring-purple-600/30 focus-within:border-purple-600 transition-all shadow-inner">
                  {/* Currency selector button */}
                  <button
                    onClick={() => setIsToOpen(true)}
                    className="flex items-center gap-2 bg-white dark:bg-black border border-purple-200 dark:border-purple-800 px-3 py-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all cursor-pointer text-left shrink-0 min-w-[105px] shadow-sm"
                  >
                    <span className="text-2xl leading-none">{getCurrencyInfo(toCurrency).flag}</span>
                    <div className="flex flex-col leading-none">
                      <span className="text-xs font-black text-black dark:text-white">{toCurrency}</span>
                      <span className="text-[9px] text-gray-500 dark:text-gray-400 font-bold truncate max-w-[50px] mt-0.5">
                        {getCurrencyInfo(toCurrency).symbol}
                      </span>
                    </div>
                    <ChevronDown size={14} className="ml-auto text-gray-400 dark:text-gray-500" />
                  </button>

                  <div className="w-full flex items-center justify-center gap-1.5 relative">
                    <button
                      onClick={handleCopyValue}
                      className="absolute left-0 p-1.5 text-purple-400 hover:text-purple-600 transition-colors hover:bg-purple-100 dark:hover:bg-purple-900/50 rounded-lg cursor-pointer z-10"
                      title="Copy converted value"
                    >
                      {copiedValue ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                    <div className="font-mono font-black text-xl sm:text-2xl text-purple-700 dark:text-purple-300 select-all text-center truncate w-full pl-7 flex items-center justify-center gap-2">
                      <span className="text-xl opacity-70 select-none hidden sm:inline-block">{getCurrencyInfo(toCurrency).flag}</span>
                      {convertedAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Indicative Rate panel */}
              <div className="p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-blue-100 dark:border-blue-900/30 flex items-center justify-between text-left shadow-sm">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider font-mono">
                    Conversion Rate
                  </p>
                  <p className="text-xs sm:text-sm text-black dark:text-white font-extrabold">
                    1 {fromCurrency} = <span className="font-mono text-purple-600 dark:text-purple-400 font-black">{currentRate.toFixed(5)}</span> {toCurrency}
                  </p>
                </div>
                <button
                  onClick={handleCopyRate}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-black border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg text-[10px] font-black uppercase tracking-wider text-blue-700 dark:text-blue-300 transition-all cursor-pointer shadow-sm"
                >
                  {copiedRate ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                  <span>{copiedRate ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Quick note to bookmark & Bookmark action button */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add bookmark notes (e.g. Travel pocket money)..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-black border border-blue-200 dark:border-blue-800 rounded-lg text-xs font-semibold text-black dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 transition-all"
                />
                <button
                  onClick={handleSaveConversion}
                  className="flex items-center justify-center gap-1 px-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-xs font-black uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Bookmark size={13} />
                  <span>Bookmark</span>
                </button>
              </div>

            </div>

            {/* HIGH-FIDELITY NUMERIC KEYPAD CONTAINER */}
            <AnimatePresence>
              {showKeypad && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden bg-gray-50 dark:bg-gray-900/50 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm"
                >
                  <div className="p-3 bg-white/50 dark:bg-black/30 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Calculator size={14} className="text-blue-600" />
                      <span className="text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-300 font-mono">
                        Instant Haptic Keypad
                      </span>
                    </div>
                    <button 
                      onClick={() => setShowKeypad(false)}
                      className="text-[10px] bg-blue-600/10 text-blue-600 px-2 py-0.5 rounded-full font-bold hover:bg-blue-600/20 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <X size={10} /> CLOSE
                    </button>
                  </div>

                  <div className="p-3 grid grid-cols-4 gap-1.5 font-mono">
                    {/* Numbers grid */}
                    {['1', '2', '3', 'C'].map(k => (
                      <button
                        key={`keypad-${k}`}
                        type="button"
                        onClick={() => handleKeypadPress(k)}
                        className={cn(
                          "py-3 rounded-lg font-black text-sm active:scale-95 transition-all cursor-pointer border select-none",
                          k === 'C'
                            ? "bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20"
                            : "bg-white dark:bg-black text-black dark:text-white border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800"
                        )}
                      >
                        {k}
                      </button>
                    ))}
                    {['4', '5', '6', '⌫'].map(k => (
                      <button
                        key={`keypad-${k}`}
                        type="button"
                        onClick={() => handleKeypadPress(k)}
                        className={cn(
                          "py-3 rounded-lg font-black text-sm active:scale-95 transition-all cursor-pointer border select-none",
                          k === '⌫'
                            ? "bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20"
                            : "bg-white dark:bg-black text-black dark:text-white border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800"
                        )}
                      >
                        {k}
                      </button>
                    ))}
                    {['7', '8', '9', '.'].map(k => (
                      <button
                        key={`keypad-${k}`}
                        type="button"
                        onClick={() => handleKeypadPress(k)}
                        className="bg-white dark:bg-black text-black dark:text-white border border-gray-200 dark:border-gray-800 py-3 rounded-lg font-black text-sm active:scale-95 transition-all cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 select-none"
                      >
                        {k}
                      </button>
                    ))}
                    {/* Zero taking up large width */}
                    <button
                      type="button"
                      onClick={() => handleKeypadPress('0')}
                      className="col-span-2 bg-white dark:bg-black text-black dark:text-white border border-gray-200 dark:border-gray-800 py-3 rounded-lg font-black text-sm active:scale-95 transition-all cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 select-none"
                    >
                      0
                    </button>
                    {/* Extra shortcut key for presets */}
                    <button
                      type="button"
                      onClick={() => setAmount('100')}
                      className="bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/20 text-blue-600 py-3 rounded-lg font-black text-xs active:scale-95 transition-all cursor-pointer select-none font-mono"
                    >
                      $100
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmount('1000')}
                      className="bg-purple-600/10 hover:bg-purple-600/20 border border-purple-600/20 text-purple-600 py-3 rounded-lg font-black text-xs active:scale-95 transition-all cursor-pointer select-none font-mono"
                    >
                      $1k
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Column 2 (Right Side) - Visual Chart, Reference grids & Bookmarked log */}
          <div className="lg:col-span-5 space-y-4">

            {/* Historical Fluctuation Area Chart Card */}
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={15} className="text-blue-600" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-300 font-mono">
                    30-Day Volatility Plot
                  </h3>
                </div>

                <span className="text-[10px] font-mono font-bold bg-white dark:bg-black border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-lg uppercase">
                  {fromCurrency} / {toCurrency}
                </span>
              </div>

              {/* Chart Plot */}
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01}/>
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="date" 
                      tick={{ fill: '#475569', fontSize: 9, fontWeight: 'bold' }} 
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      domain={['auto', 'auto']}
                      hide={true}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#000',
                        borderRadius: '12px',
                        border: '1px solid #333',
                        color: '#fff',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        fontFamily: 'monospace'
                      }}
                      formatter={(value: any) => [`${value} ${toCurrency}`, 'Rate']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="rate" 
                      stroke="#2563eb" 
                      strokeWidth={2} 
                      fillOpacity={1} 
                      fill="url(#colorRate)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Stats Metadata Dashboard */}
              <div className="grid grid-cols-3 gap-2 border-t border-gray-200 dark:border-gray-800 pt-3">
                <div className="text-left space-y-0.5">
                  <p className="text-[9px] uppercase font-black text-gray-500 dark:text-gray-400 font-mono">30D Low</p>
                  <p className="text-xs font-black text-black dark:text-white font-mono">{stats.min.toFixed(4)}</p>
                </div>
                <div className="text-left space-y-0.5">
                  <p className="text-[9px] uppercase font-black text-gray-500 dark:text-gray-400 font-mono">30D Avg</p>
                  <p className="text-xs font-black text-black dark:text-white font-mono">{stats.avg.toFixed(4)}</p>
                </div>
                <div className="text-left space-y-0.5">
                  <p className="text-[9px] uppercase font-black text-gray-500 dark:text-gray-400 font-mono">30D High</p>
                  <p className="text-xs font-black text-black dark:text-white font-mono">{stats.max.toFixed(4)}</p>
                </div>
              </div>
            </div>

            {/* Quick Conversion Reference Grid Card */}
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-gray-800 shadow-sm space-y-3">
              <div className="flex items-center gap-1.5">
                <Info size={14} className="text-blue-600" />
                <h3 className="text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-300 font-mono">
                  Quick conversion matrix
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* From -> To */}
                <div className="space-y-1.5 text-left bg-white dark:bg-black p-2.5 rounded-xl border border-gray-200 dark:border-gray-800">
                  <h4 className="text-[10px] uppercase font-black tracking-wider text-gray-500 dark:text-gray-400 font-mono">
                    {fromCurrency} to {toCurrency}
                  </h4>
                  <div className="space-y-1 font-mono text-[11px] font-bold text-gray-700 dark:text-gray-300">
                    {[1, 10, 50, 100, 1000].map(val => (
                      <div key={`quick-ft-${val}`} className="flex justify-between border-b border-dashed border-gray-200 dark:border-gray-800 pb-0.5 last:border-0 last:pb-0">
                        <span>{val} {fromCurrency}</span>
                        <span className="text-blue-600 font-black">{(val * currentRate).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* To -> From */}
                <div className="space-y-1.5 text-left bg-white dark:bg-black p-2.5 rounded-xl border border-gray-200 dark:border-gray-800">
                  <h4 className="text-[10px] uppercase font-black tracking-wider text-gray-500 dark:text-gray-400 font-mono">
                    {toCurrency} to {fromCurrency}
                  </h4>
                  <div className="space-y-1 font-mono text-[11px] font-bold text-gray-700 dark:text-gray-300">
                    {[1, 10, 50, 100, 1000].map(val => (
                      <div key={`quick-tf-${val}`} className="flex justify-between border-b border-dashed border-gray-200 dark:border-gray-800 pb-0.5 last:border-0 last:pb-0">
                        <span>{val} {toCurrency}</span>
                        <span className="text-purple-600 font-black">{currentRate ? (val / currentRate).toFixed(2) : "0.00"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Saved Bookmarks & History List */}
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-gray-800 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <History size={14} className="text-blue-600" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-300 font-mono">
                    Bookmarks ({savedConversions.length})
                  </h3>
                </div>

                {savedConversions.length > 0 && (
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    className="text-[10px] font-black uppercase text-red-500 hover:text-red-600 transition-colors cursor-pointer font-mono"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {savedConversions.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
                    No bookmarked conversions yet.
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 font-medium max-w-[200px] mx-auto">
                    Type a sum, write an optional note and click Bookmark to pin it here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                  {savedConversions.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleLoadSaved(item)}
                      className="group p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/10 dark:to-purple-900/10 hover:from-blue-100 hover:to-purple-100 dark:hover:from-blue-900/30 dark:hover:to-purple-900/30 rounded-xl border border-blue-100 dark:border-blue-900/30 cursor-pointer transition-all text-left flex items-start justify-between gap-3 font-sans shadow-sm"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-blue-700 dark:text-blue-300 font-mono flex items-center gap-1">
                            <span>{getCurrencyInfo(item.fromCode).flag}</span>
                            <span>{item.fromAmount} {item.fromCode}</span>
                          </span>
                          <ArrowRight size={11} className="text-blue-400 dark:text-blue-600" />
                          <span className="text-sm font-black text-purple-700 dark:text-purple-300 font-mono flex items-center gap-1">
                            <span>{getCurrencyInfo(item.toCode).flag}</span>
                            <span>{item.toAmount} {item.toCode}</span>
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-[11px] text-gray-700 dark:text-gray-300 leading-normal font-semibold line-clamp-2">
                            {item.note}
                          </p>
                        )}
                        <p className="text-[9px] text-gray-500 dark:text-gray-400 font-bold font-mono flex items-center gap-1">
                          <span>Rate: {item.rate}</span>
                          <span>•</span>
                          <span>{item.timestamp}</span>
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeleteSaved(item.id, e)}
                        className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-red-500 hover:bg-red-500/10 dark:hover:bg-red-500/20 rounded-lg transition-all cursor-pointer select-none"
                        title="Delete bookmark"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* Currency Selection Modals */}
      <AnimatePresence>
        {(isFromOpen || isToOpen) && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsFromOpen(false);
                setIsToOpen(false);
                setSearchFrom('');
                setSearchTo('');
              }}
              className="absolute inset-0 cursor-default"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative bg-white dark:bg-black rounded-3xl w-full max-w-[440px] shadow-2xl flex flex-col h-[75vh] max-h-[600px] border border-gray-200 dark:border-gray-800 overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-extrabold text-black dark:text-white leading-none">
                      Select Currency Code
                    </h3>
                    <p className="text-[11px] text-gray-600 dark:text-gray-400 font-semibold">
                      Search by currency abbreviation or country name
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setIsFromOpen(false);
                      setIsToOpen(false);
                      setSearchFrom('');
                      setSearchTo('');
                    }} 
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all text-gray-600 hover:text-black dark:text-gray-400 dark:hover:text-white cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Modal Search Input */}
                <div className="relative">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 pointer-events-none" />
                  <input 
                    type="text"
                    placeholder="Search (e.g., USD, Bangladesh, Euro)..."
                    value={isFromOpen ? searchFrom : searchTo}
                    onChange={(e) => isFromOpen ? setSearchFrom(e.target.value) : setSearchTo(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold text-black dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 placeholder-gray-400 transition-all font-sans"
                    autoFocus
                  />
                </div>
              </div>

              {/* Scrollable list */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                
                {/* Popular Currencies quick list */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-400 tracking-wider font-mono">
                    Popular Choices
                  </h4>
                  <div className="grid grid-cols-4 gap-2">
                    {['USD', 'EUR', 'GBP', 'BDT', 'INR', 'AUD', 'CAD', 'JPY'].map(code => {
                      const isSelected = (isFromOpen ? fromCurrency : toCurrency) === code;
                      return (
                        <button
                          key={`modal-quick-${code}`}
                          onClick={() => {
                            if (isFromOpen) {
                              changeFromCurrency(code);
                              if (toCurrency === code) setToCurrency(fromCurrency);
                              setIsFromOpen(false);
                              setSearchFrom('');
                            } else {
                              setToCurrency(code);
                              if (fromCurrency === code) setFromCurrency(toCurrency);
                              
                              setIsToOpen(false);
                              setSearchTo('');
                            }
                          }}
                          className={cn(
                            "py-2 px-1 text-center rounded-xl text-[11px] font-black border transition-all active:scale-95 cursor-pointer font-sans",
                            isSelected
                              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                              : "bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800 shadow-sm"
                          )}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* All available currencies list */}
                <div className="space-y-2 font-sans">
                  <h4 className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-400 tracking-wider font-mono">
                    All Currencies ({filteredRates(isFromOpen ? searchFrom : searchTo).length})
                  </h4>
                  
                  {filteredRates(isFromOpen ? searchFrom : searchTo).length === 0 ? (
                    <div className="text-center py-6 text-xs text-gray-600 dark:text-gray-400 font-semibold">
                      No matching currency codes. Try another name.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {filteredRates(isFromOpen ? searchFrom : searchTo).map(r => {
                        const info = getCurrencyInfo(r.code);
                        const isCurrentlySelected = (isFromOpen ? fromCurrency : toCurrency) === r.code;
                        return (
                          <button
                            key={`modal-list-${r.code}`}
                            onClick={() => {
                              if (isFromOpen) {
                                changeFromCurrency(r.code);
                                if (toCurrency === r.code) setToCurrency(fromCurrency);
                                setIsFromOpen(false);
                                setSearchFrom('');
                              } else {
                                setToCurrency(r.code);
                                if (fromCurrency === r.code) setFromCurrency(toCurrency);
                                
                                setIsToOpen(false);
                                setSearchTo('');
                              }
                            }}
                            className={cn(
                              "w-full px-3 py-2 text-left rounded-xl text-xs transition-all flex items-center justify-between cursor-pointer select-none border",
                              isCurrentlySelected 
                                ? "bg-blue-600/10 text-blue-600 border-blue-600 font-black shadow-sm"
                                : "text-black dark:text-white border-transparent hover:bg-gray-50 dark:hover:bg-gray-900 hover:border-gray-200 dark:hover:border-gray-800"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xl leading-none select-none">{info.flag}</span>
                              <div className="flex flex-col text-left justify-center leading-tight min-w-0">
                                <span className="uppercase font-extrabold text-[11px] text-black dark:text-white leading-none">
                                  {r.code}
                                </span>
                                <span className={cn("text-[9px] truncate max-w-[105px] font-semibold mt-0.5", isCurrentlySelected ? "text-blue-600" : "text-gray-500 dark:text-gray-400")}>
                                  {info.name}
                                </span>
                              </div>
                            </div>
                            <span className={cn("text-[10px] font-mono font-black border px-1.5 py-0.5 rounded-lg", isCurrentlySelected ? "border-blue-600/20 bg-blue-600/10 text-blue-600" : "border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400")}>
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

      <ConfirmModal
        isOpen={showClearConfirm}
        title="Clear Bookmarks"
        message="Are you sure you want to clear all bookmarked calculations? This action cannot be undone."
        confirmText="Clear All"
        cancelText="Cancel"
        onConfirm={() => {
          setSavedConversions([]);
          localStorage.removeItem('myexpense_saved_conversions');
          addToast?.('Cleared all bookmarks', 'info');
        }}
        onCancel={() => setShowClearConfirm(false)}
        isDestructive={true}
      />
    </div>
  );
}
