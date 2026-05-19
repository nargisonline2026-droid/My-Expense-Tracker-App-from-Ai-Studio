import React from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { 
  Building, 
  Home, 
  Wallet, 
  CreditCard, 
  PlusCircle, 
  Trash2, 
  ArrowUp, 
  ArrowDown,
  PieChart as PieIcon,
  Plus,
  Landmark,
  Coins,
  Gem,
  Car,
  TrendingUp,
  GraduationCap,
  Receipt
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

export function NetWorth() {
  const { netWorthSnapshots, settings, addNetWorthSnapshot } = useApp();

  const currentSnapshot = netWorthSnapshots[0] || { assets: [], liabilities: [], date: new Date().toISOString().slice(0, 7) };
  
  let totalAssets = 0;
  currentSnapshot.assets.forEach((a: any) => totalAssets += a.value);
  
  let totalLiabilities = 0;
  currentSnapshot.liabilities.forEach((l: any) => totalLiabilities += l.value);

  const netWorthValue = totalAssets - totalLiabilities;

  const chartData = [...netWorthSnapshots].reverse().map(s => {
    let assets = 0;
    s.assets.forEach((a: any) => assets += a.value);
    let liabilities = 0;
    s.liabilities.forEach((l: any) => liabilities += l.value);
    return {
      date: s.date,
      netWorth: assets - liabilities,
    };
  });

  const handleTakeSnapshot = () => {
    addNetWorthSnapshot({
      date: new Date().toISOString().slice(0, 7),
      assets: currentSnapshot.assets,
      liabilities: currentSnapshot.liabilities,
    });
  };

  return (
    <div id="networth-view" className="space-y-10 pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
           <h2 className="text-3xl font-bold text-black tracking-tight">Equity Architecture</h2>
           <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">Analysis of total operational assets and outstanding liabilities</p>
        </div>
        <button 
          onClick={handleTakeSnapshot}
          className="btn-primary"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Update Snapshot</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Stats */}
        <div className="lg:col-span-2 space-y-6">
           <div className="card-professional !p-8 md:!p-10 relative overflow-hidden group">
             <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-10 relative z-10">
                <div className="space-y-1">
                   <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">Current Net Worth</p>
                   <h3 className="text-4xl md:text-5xl font-bold text-black tabular-nums tracking-tight">
                     {formatCurrency(netWorthValue, settings.currency)}
                   </h3>
                </div>
                <div className="w-12 h-12 bg-surface-50 text-black rounded-xl flex items-center justify-center shadow-sm border border-surface-200">
                   <Landmark size={24} />
                </div>
             </div>

             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 relative z-10">
                <div className="p-6 bg-surface-50 rounded-2xl border border-surface-100 transition-colors hover:bg-white hover:shadow-sm">
                   <div className="flex items-center gap-2 text-success mb-2">
                      <ArrowUp size={16} strokeWidth={3} />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Total Assets</span>
                   </div>
                   <p className="text-2xl font-bold text-black tabular-nums tracking-tight">{formatCurrency(totalAssets, settings.currency)}</p>
                </div>
                <div className="p-6 bg-surface-50 rounded-2xl border border-surface-100 transition-colors hover:bg-white hover:shadow-sm">
                   <div className="flex items-center gap-2 text-danger mb-2">
                      <ArrowDown size={16} strokeWidth={3} />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Total Liabilities</span>
                   </div>
                   <p className="text-2xl font-bold text-black tabular-nums tracking-tight">{formatCurrency(totalLiabilities, settings.currency)}</p>
                </div>
             </div>

             <div className="h-[300px] w-full mt-4 relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#000000" stopOpacity={0.05}/>
                        <stop offset="95%" stopColor="#000000" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }} 
                      dy={10}
                      tickFormatter={(val) => val.split('-')[1] + '/' + val.split('-')[0].slice(2)}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 700, fontSize: '12px' }}
                      labelStyle={{ fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase', fontSize: '10px', color: '#64748b' }}
                    />
                    <Area type="monotone" dataKey="netWorth" stroke="#000000" strokeWidth={3} fillOpacity={1} fill="url(#colorNet)" />
                  </AreaChart>
                </ResponsiveContainer>
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AssetList title="Asset Items" items={currentSnapshot.assets} color="bg-success/10 text-success" currency={settings.currency} />
              <LiabilityList title="Liability Items" items={currentSnapshot.liabilities} color="bg-danger/10 text-danger" currency={settings.currency} />
           </div>
        </div>

        <div className="space-y-6">
           <div className="card-professional space-y-8">
              <div className="flex items-center gap-3 text-black">
                 <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <PieIcon size={18} />
                 </div>
                 <h3 className="font-bold text-lg tracking-tight">Distribution</h3>
              </div>
              <div className="space-y-6">
                 {Array.from(new Set(currentSnapshot.assets.map(a => a.type))).map(type => {
                   const value = currentSnapshot.assets.filter(a => a.type === type).reduce((sum, a) => sum + a.value, 0);
                   const p = (value / totalAssets) * 100;
                   return (
                     <div key={type} className="space-y-2">
                        <div className="flex justify-between items-end">
                           <div className="space-y-0.5">
                              <span className="text-[10px] font-bold text-surface-400 uppercase tracking-wider block">{type.replace('_', ' ')}</span>
                              <span className="text-sm font-bold text-black">{formatCurrency(value, settings.currency)}</span>
                           </div>
                           <div className="text-right">
                              <span className="text-xs font-bold text-primary tabular-nums">{p.toFixed(1)}%</span>
                           </div>
                        </div>
                        <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
                           <motion.div 
                             initial={{ width: 0 }}
                             animate={{ width: `${p}%` }}
                             className="h-full bg-black rounded-full"
                           />
                        </div>
                     </div>
                   );
                 })}
              </div>
           </div>

           <div className="bg-black p-10 rounded-3xl text-white shadow-lg relative overflow-hidden">
              <div className="relative z-10">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-6">Financial Insight</h4>
                <div className="space-y-8">
                  <p className="text-xl font-bold leading-tight tracking-tight text-white/90">
                    "Consistent tracking is the key to long-term financial growth and stability."
                  </p>
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-primary">
                        <Coins size={20} />
                     </div>
                     <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">Balance Statement</p>
                        <p className="text-[10px] text-white/40 font-bold tracking-wider">LAST UPDATED: {new Date(currentSnapshot.date).toLocaleDateString()}</p>
                     </div>
                  </div>
                </div>
              </div>
           </div>
        </div>
      </div>
    </div>

  );
}

function AssetList({ title, items, color, currency }: any) {
  return (
    <div className="card-professional !p-8 space-y-8">
       <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className={cn("w-10 h-10 rounded-xl shadow-sm flex items-center justify-center", color)}>
                <ArrowUp size={20} strokeWidth={3} />
             </div>
             <h4 className="font-bold text-black tracking-tight text-lg">{title}</h4>
          </div>
          <button className="w-8 h-8 flex items-center justify-center bg-surface-50 text-surface-400 rounded-lg hover:bg-black hover:text-white transition-all border border-surface-200">
             <Plus size={16} />
          </button>
       </div>
       <div className="space-y-4">
          {items.map((item: any, i: number) => (
            <div key={i} className="flex justify-between items-center group p-3 rounded-xl hover:bg-surface-50 transition-all border border-transparent hover:border-surface-100">
               <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-surface-400 group-hover:text-primary shadow-sm border border-surface-100 transition-all">
                     {getAssetIcon(item.type)}
                  </div>
                  <span className="text-sm font-semibold text-surface-700 tracking-tight">{item.name}</span>
               </div>
               <span className="text-sm font-bold text-black tabular-nums tracking-tight">{formatCurrency(item.value, currency)}</span>
            </div>
          ))}
          {items.length === 0 && <p className="text-xs text-surface-400 italic text-center py-8 border border-dashed border-surface-100 rounded-xl">No asset items registered.</p>}
       </div>
    </div>
  );
}

function LiabilityList({ title, items, color, currency }: any) {
  return (
    <div className="card-professional !p-8 space-y-8">
       <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className={cn("w-10 h-10 rounded-xl shadow-sm flex items-center justify-center", color)}>
                <ArrowDown size={20} strokeWidth={3} />
             </div>
             <h4 className="font-bold text-black tracking-tight text-lg">{title}</h4>
          </div>
          <button className="w-8 h-8 flex items-center justify-center bg-surface-50 text-surface-400 rounded-lg hover:bg-danger hover:text-white transition-all border border-surface-200">
             <Plus size={16} />
          </button>
       </div>
       <div className="space-y-4">
          {items.map((item: any, i: number) => (
            <div key={i} className="flex justify-between items-center group p-3 rounded-xl hover:bg-surface-50 transition-all border border-transparent hover:border-surface-100">
               <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-surface-400 group-hover:text-danger shadow-sm border border-surface-100 transition-all">
                     {getLiabilityIcon(item.type)}
                  </div>
                  <span className="text-sm font-semibold text-surface-700 tracking-tight">{item.name}</span>
               </div>
               <span className="text-sm font-bold text-black tabular-nums tracking-tight">{formatCurrency(item.value, currency)}</span>
            </div>
          ))}
           {items.length === 0 && <p className="text-xs text-surface-400 italic text-center py-8 border border-dashed border-surface-100 rounded-xl">No liability items detected.</p>}
       </div>
    </div>
  );
}

function getAssetIcon(type: string) {
  switch(type) {
    case 'real_estate': return <Home size={18} />;
    case 'vehicle': return <Car size={18} />;
    case 'investment': return <TrendingUp size={18} />;
    case 'cash': return <Coins size={18} />;
    default: return <Wallet size={18} />;
  }
}

function getLiabilityIcon(type: string) {
  switch(type) {
    case 'mortgage': return <Home size={18} />;
    case 'credit_card': return <CreditCard size={18} />;
    case 'student_loan': return <GraduationCap size={18} />;
    default: return <Receipt size={18} />;
  }
}
