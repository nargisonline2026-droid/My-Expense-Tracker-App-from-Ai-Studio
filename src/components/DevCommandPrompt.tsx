import React, { useState, useRef, useEffect } from 'react';
import { Terminal, X, ArrowRight, CornerDownLeft, Play, RefreshCw, Smartphone, Check, Trash2, ShieldAlert } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface LogLine {
  text: string;
  type: 'system' | 'success' | 'error' | 'input';
  time: string;
}

const GENERAL_TABS = [
  'dashboard', 'transactions', 'budgets', 'loan-manager', 
  'tax-calculation', 'goals', 'recurring', 'splits', 
  'currency-converter', 'settings'
];

export function DevCommandPrompt() {
  const { 
    user, 
    isLocalMode, 
    enableLocalMode, 
    addTransaction, 
    addGoal,
    updateSettings, 
    settings, 
    showNotification,
    transactions,
    goals
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [logs, setLogs] = useState<LogLine[]>([
    { text: '📊 Preview Live Command Node initialized.', type: 'system', time: new Date().toLocaleTimeString() },
    { text: 'Type "/help" to view custom commands.', type: 'system', time: new Date().toLocaleTimeString() }
  ]);
  
  const consoleBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (consoleBottomRef.current) {
      consoleBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isOpen]);

  const addLog = (text: string, type: 'system' | 'success' | 'error' | 'input') => {
    setLogs(prev => [...prev, {
      text,
      type,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }]);
  };

  const handleCommand = (cmdStr: string) => {
    const trimmed = cmdStr.trim();
    if (!trimmed) return;

    addLog(`> ${trimmed}`, 'input');
    setInputVal('');

    const parts = trimmed.split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch (command) {
      case '/help':
        addLog('💡 Connected Command Prompt Menu:', 'system');
        addLog('/goto <tab> - Switch view (e.g., /goto budgets, /goto splits, /goto settings)', 'system');
        addLog('/sync toggle - Pause/Resume continuous Firestore sync', 'system');
        addLog('/local toggle - Swap local recovery persistence modes', 'system');
        addLog('/inject demo - Instantly inject realistic dummy transactions for preview analytics', 'system');
        addLog('/inject goal - Inject custom preview saving target models', 'system');
        addLog('/currency <code> - Update global active currency base (USD, EUR, BDT, GBP, etc.)', 'system');
        addLog('/theme <light|dark> - Switch layout background render modes', 'system');
        addLog('/notify <msg> - Prompt notification validation message alerts', 'system');
        addLog('/user - View current credentials, persistent claims & country network states', 'system');
        addLog('/clear - Reset current logs window outputs', 'system');
        addLog('/clear-data - Hard wipe browser local cache states', 'system');
        break;

      case '/goto': {
        if (!args[0]) {
          addLog('Usage: /goto [tab]. Tabs: ' + GENERAL_TABS.join(', '), 'error');
          break;
        }
        const targetTab = args[0].toLowerCase();
        if (GENERAL_TABS.includes(targetTab)) {
          const event = new CustomEvent('set-active-tab', { detail: targetTab });
          window.dispatchEvent(event);
          addLog(`🚀 Navigated app layout state to: [${targetTab}]`, 'success');
        } else {
          addLog(`Invalid tab: "${targetTab}". Allowed tabs: ${GENERAL_TABS.join(', ')}`, 'error');
        }
        break;
      }

      case '/sync':
        if (args[0]?.toLowerCase() === 'toggle') {
          const nextVal = !settings.firebaseSyncDisabled;
          updateSettings({ firebaseSyncDisabled: nextVal });
          addLog(`🔄 continuous sync changed: ${nextVal ? 'PAUSED (Local Only)' : 'ACTIVE (Cloud Backups)'}`, 'success');
        } else {
          addLog('Usage: /sync toggle', 'error');
        }
        break;

      case '/local':
        if (args[0]?.toLowerCase() === 'toggle') {
          const nextVal = !isLocalMode;
          enableLocalMode(nextVal);
          addLog(`🏠 Local recovery engine bypass: [${nextVal ? 'ENABLED' : 'DISABLED'}]`, 'success');
        } else {
          addLog('Usage: /local toggle', 'error');
        }
        break;

      case '/currency': {
        if (!args[0]) {
          addLog('Usage: /currency [CODE] (e.g. /currency USD, /currency EUR, /currency BDT)', 'error');
          break;
        }
        const currencyCode = args[0].toUpperCase();
        updateSettings({ ...settings, lastUsedCurrency: currencyCode, currency: currencyCode });
        addLog(`💰 Default Base Currency updated to: ${currencyCode}`, 'success');
        break;
      }

      case '/theme': {
        const t = args[0]?.toLowerCase();
        if (t === 'light' || t === 'dark') {
          updateSettings({ ...settings, theme: t });
          addLog(`🌗 Layout background shifted to: ${t.toUpperCase()} mode`, 'success');
        } else {
          addLog('Usage: /theme [light|dark]', 'error');
        }
        break;
      }

      case '/notify': {
        if (args.length === 0) {
          addLog('Usage: /notify <message text>', 'error');
          break;
        }
        const msg = args.join(' ');
        showNotification('App Terminal Update', msg);
        addLog('📢 In-app notification banner triggered successfully.', 'success');
        break;
      }

      case '/user': {
        const statusStr = user 
          ? `Authenticated: ${user.email} (UID: ${user.uid.substring(0,6)}...)` 
          : 'Offline Mode (No user claims bound)';
        addLog(`👤 Profile Claim Matrix: ${statusStr}`, 'system');
        addLog(`🌍 Connection: Bypass Local Persistence is ${isLocalMode ? 'ON' : 'OFF'}`, 'system');
        addLog(`📊 Synchronization: Cloud real-time backups are ${settings.firebaseSyncDisabled ? 'PAUSED' : 'ACTIVE'}`, 'system');
        break;
      }

      case '/clear':
        setLogs([]);
        break;

      case '/clear-data':
        window.localStorage.clear();
        addLog('🗑️ Browser storage caches and settings wiped completely!', 'error');
        addLog('Refreshing app sandbox in 1.5 seconds...', 'system');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
        break;

      case '/inject': {
        const sub = args[0]?.toLowerCase();
        const firstMember = settings.members?.[0]?.id || 'local-member';
        
        if (sub === 'demo') {
          const now = new Date().toISOString().split('T')[0];
          const demoTx = [
            { amount: 2500, category: 'income', type: 'income' as const, notes: 'Direct Deposit Paycheck', date: now },
            { amount: 15.50, category: 'dining', type: 'expense' as const, notes: 'Organic Hot Brew Coffee', date: now },
            { amount: 800, category: 'rent', type: 'expense' as const, notes: 'Cozy Downtown Loft Lease', date: now },
            { amount: 45.90, category: 'utilities', type: 'expense' as const, notes: 'Fiber Optic High-Speed Web', date: now },
            { amount: 12.99, category: 'leisure', type: 'expense' as const, notes: 'Premium Music Stream Plan', date: now },
          ];

          demoTx.forEach(t => {
            addTransaction({
              date: t.date,
              amount: t.amount,
              category: t.category,
              memberId: firstMember,
              notes: t.notes,
              type: t.type,
              paidById: firstMember,
              comments: [],
              currency: settings.currency || 'USD'
            });
          });

          addLog('🎉 Injected 5 realistic preview transactions successfully!', 'success');
          addLog('Re-render triggered. Charts and lists populated successfully.', 'success');
        } else if (sub === 'goal') {
          const deadline = new Date();
          deadline.setMonth(deadline.getMonth() + 6);
          const deadlineStr = deadline.toISOString().split('T')[0];
          
          addGoal({
            name: '🌴 Escape Summer Getaway Trip',
            target: 1500,
            current: 450,
            deadline: deadlineStr,
            type: 'savings',
            contributions: [
              { amount: 300, date: new Date().toISOString().split('T')[0], notes: 'Initial stash reserve' },
              { amount: 150, date: new Date().toISOString().split('T')[0], notes: 'Bonus side-gig allocation' }
            ]
          });
          
          addLog('🎯 Saved target goal [Escape Summer Getaway Trip] injected successfully!', 'success');
        } else {
          addLog('Usage: /inject [demo|goal]', 'error');
        }
        break;
      }

      default:
        addLog(`Unknown terminal script: "${command}". Enter "/help" for list of valid commands!`, 'error');
        break;
    }
  };

  const handleQuickAction = (cmd: string) => {
    handleCommand(cmd);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <>
      {/* Absolute Trigger Button for Command Prompt */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          onClick={() => {
            setIsOpen(!isOpen);
            setTimeout(() => {
              if (!isOpen && inputRef.current) inputRef.current.focus();
            }, 100);
          }}
          className={`w-12 h-12 rounded-full flex items-center justify-center shadow-2xl cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 border-2 ${
            isOpen 
              ? 'bg-rose-500 text-white border-rose-400 rotate-90' 
              : 'bg-slate-900 border-emerald-500 text-emerald-400 dark:bg-slate-950 dark:border-emerald-400'
          }`}
          title="Toggle Connected Preview Console"
        >
          {isOpen ? <X size={20} /> : <Terminal size={20} className="animate-pulse" />}
        </button>
      </div>

      {/* Floating Panel Console container */}
      {isOpen && (
        <div className="fixed bottom-20 right-6 w-[360px] sm:w-[420px] max-w-[calc(100vw-2rem)] h-[440px] z-50 bg-slate-950/95 border-2 border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden font-mono text-xs backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-emerald-400 font-bold tracking-wider text-[10px] uppercase">Live Command Prompt</span>
            </div>
            <div className="flex gap-1">
              <span className="text-[10px] text-slate-500 italic">Pre-release Sandbox</span>
            </div>
          </div>

          {/* Prompt quick tools */}
          <div className="px-3 py-2 bg-slate-900/60 border-b border-slate-800 flex flex-wrap gap-1.5 shrink-0">
            <button 
              onClick={() => handleQuickAction('/help')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-all cursor-pointer"
            >
              /help
            </button>
            <button 
              onClick={() => handleQuickAction('/user')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-all cursor-pointer"
            >
              /user
            </button>
            <button 
              onClick={() => handleQuickAction('/inject demo')}
              className="px-2 py-1 rounded bg-emerald-950 hover:bg-emerald-900 border border-emerald-800/50 text-emerald-400 text-[10px] transition-all cursor-pointer font-bold"
            >
              🚀 Inject Demo
            </button>
            <button 
              onClick={() => handleQuickAction('/sync toggle')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-all cursor-pointer"
            >
              🔄 Toggle Sync
            </button>
            <button 
              onClick={() => handleQuickAction('/clear')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-all cursor-pointer"
            >
              Clear Screen
            </button>
          </div>

          {/* Logs Terminal Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-2.5 text-slate-300 bg-slate-950/80 custom-scrollbar scroll-smooth">
            {logs.length === 0 ? (
              <p className="text-center text-slate-600 italic text-[11px] pt-8">Console cleared. Enter commands above to debug instantly.</p>
            ) : (
              logs.map((log, idx) => (
                <div key={idx} className="flex gap-2.5 items-start leading-relaxed text-[11px]">
                  <span className="text-slate-600 select-none text-[9px] shrink-0 pt-0.5">{log.time}</span>
                  <p className={`whitespace-pre-wrap break-all ${
                    log.type === 'input' ? 'text-slate-400 font-bold' :
                    log.type === 'error' ? 'text-rose-400 font-bold border-l-2 border-rose-500 pl-1.5 bg-rose-950/20 py-0.5 rounded' :
                    log.type === 'success' ? 'text-emerald-400 font-semibold border-l-2 border-emerald-500 pl-1.5 bg-emerald-950/20 py-0.5 rounded' : 
                    'text-slate-300'
                  }`}>
                    {log.text}
                  </p>
                </div>
              ))
            )}
            <div ref={consoleBottomRef} />
          </div>

          {/* Form Command Terminal input */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleCommand(inputVal);
            }}
            className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2 shrink-0"
          >
            <span className="text-emerald-400 font-black animate-pulse select-none shrink-0">$</span>
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder='Type terminal query or "/help"...'
              className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none font-mono text-xs select-text selection:bg-slate-700 selection:text-white"
            />
            <button 
              type="submit"
              className="p-1.5 rounded-lg bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600 hover:text-white hover:border-emerald-500 cursor-pointer transition-all"
            >
              <CornerDownLeft size={12} />
            </button>
          </form>

        </div>
      )}
    </>
  );
}
