import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { 
  Wallet, 
  ArrowRightLeft, 
  UserMinus, 
  UserPlus, 
  CheckCircle2, 
  History,
  Scale
} from 'lucide-react';

export function Splits() {
  const { transactions, settings } = useApp();
  const members = settings.members;

  // Calculate net balances between members
  // Simplified for 2 members mostly, but building for N
  const balances: Record<string, number> = {};
  members.forEach(m => balances[m.id] = 0);

  transactions.filter(t => t.type === 'expense').forEach(t => {
    const paidBy = t.paidById;
    const splitCount = members.length;
    const share = t.amount / splitCount;

    // The person who paid is "owed" the share from others
    // We'll calculate relative to member 0 for simplicity in settlement logic
    members.forEach(m => {
       if (m.id === paidBy) {
          balances[m.id] += (t.amount - share);
       } else {
          balances[m.id] -= share;
       }
    });
  });

  // Calculate who owes whom (Settlement)
  // Simple algorithm: sort balances and match largest positive with largest negative
  const settlements: { from: string, to: string, amount: number }[] = [];
  const balArray = Object.entries(balances)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => a.amount - b.amount);

  let i = 0;
  let j = balArray.length - 1;
  const tempBalances = balArray.map(b => ({ ...b }));

  while (i < j) {
     const amount = Math.min(-tempBalances[i].amount, tempBalances[j].amount);
     if (amount > 0.01) {
       settlements.push({
         from: tempBalances[i].id,
         to: tempBalances[j].id,
         amount
       });
     }
     tempBalances[i].amount += amount;
     tempBalances[j].amount -= amount;
     if (tempBalances[i].amount === 0) i++;
     if (tempBalances[j].amount === 0) j--;
  }

  return (
    <div className="space-y-4 md:space-y-6 pb-36 sm:pb-40 md:pb-12 border-none">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Balances Card */}
        <div className="card-professional space-y-4 sm:space-y-6 !p-4 sm:!p-6 md:!p-8">
          <div className="flex items-center gap-2 text-surface-900">
             <Scale size={20} className="text-primary" />
             <h3 className="text-xl font-bold tracking-tight">Member Balances</h3>
          </div>
          
          <div className="grid gap-3">
             {members.map(member => (
               <div key={member.id} className="flex items-center justify-between p-4 bg-surface-50 rounded-2xl border border-surface-200 transition-all hover:bg-surface-150 hover:shadow-sm group">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-sm transition-transform group-hover:scale-105" style={{ backgroundColor: member.color }}>
                     {member.name[0]}
                   </div>
                   <div>
                     <p className="font-bold text-surface-900 tracking-tight leading-none mb-1">{member.name}</p>
                     <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">
                       {balances[member.id] > 0 ? "To Receive" : balances[member.id] < 0 ? "To Pay" : "Balanced"}
                     </p>
                   </div>
                 </div>
                 <div className="text-right">
                   <p className={cn(
                     "text-lg font-bold tabular-nums tracking-tight",
                     balances[member.id] > 0 ? "text-success" : balances[member.id] < 0 ? "text-danger" : "text-surface-200"
                   )}>
                     {formatCurrency(Math.abs(balances[member.id]), settings.currency)}
                   </p>
                 </div>
               </div>
             ))}
          </div>
        </div>

        {/* Settlements Summary */}
        <div className="card-professional space-y-4 sm:space-y-6 !p-4 sm:!p-6 md:!p-8">
          <div className="flex items-center gap-2 text-surface-900">
             <ArrowRightLeft size={20} className="text-primary" />
             <h3 className="text-xl font-bold tracking-tight">Settlement Plan</h3>
          </div>

          <div className="space-y-4">
            {settlements.length > 0 ? settlements.map((s, idx) => {
              const fromMember = members.find(m => m.id === s.from);
              const toMember = members.find(m => m.id === s.to);
              return (
                <div key={idx} className="relative p-6 bg-surface-50 rounded-2xl border border-surface-200 group overflow-hidden">
                   <div className="flex items-center justify-between relative z-10">
                      <div className="text-center space-y-2">
                        <div className="w-12 h-12 rounded-xl mx-auto flex items-center justify-center text-white font-bold text-lg shadow-sm" style={{ backgroundColor: fromMember?.color }}>
                          {fromMember?.name[0]}
                        </div>
                        <p className="text-[10px] font-bold text-surface-900 uppercase tracking-wider">{fromMember?.name}</p>
                      </div>

                      <div className="flex flex-col items-center flex-1 px-4">
                        <div className="w-full h-px bg-surface-200 relative mb-4">
                           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface-200 px-3 py-1.5 rounded-lg border border-surface-300 shadow-sm">
                             <span className="text-xs font-bold text-surface-900 tabular-nums tracking-tight">
                               {formatCurrency(s.amount, settings.currency)}
                             </span>
                           </div>
                        </div>
                        <p className="text-[9px] font-bold text-surface-400 uppercase tracking-wider">Transfer To</p>
                      </div>

                      <div className="text-center space-y-2">
                         <div className="w-12 h-12 rounded-xl mx-auto flex items-center justify-center text-white font-bold text-lg shadow-sm" style={{ backgroundColor: toMember?.color }}>
                          {toMember?.name[0]}
                        </div>
                        <p className="text-[10px] font-bold text-surface-900 uppercase tracking-wider">{toMember?.name}</p>
                      </div>
                   </div>
                </div>
              );
            }) : (
              <div className="py-12 text-center space-y-4 bg-surface-50 rounded-2xl border border-surface-200">
                 <div className="w-16 h-16 bg-surface-200 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 size={28} className="text-success" />
                 </div>
                 <div>
                    <h4 className="font-bold text-surface-900 tracking-tight">All Settled</h4>
                    <p className="text-xs text-surface-400 mt-1 font-medium max-w-[180px] mx-auto leading-normal">Shared expenses are perfectly balanced among all members.</p>
                 </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface-50 p-6 rounded-2xl border border-surface-100">
         <h4 className="text-[10px] font-bold text-surface-400 uppercase mb-2 tracking-wider">Settlement Protocol</h4>
         <p className="text-[11px] text-surface-500 leading-relaxed max-w-3xl font-medium">
           Balances are calculated by partitioning every shared expense equally among all members. 
           The Settlement Plan identifies the most efficient path for members to settle their outstanding balances.
         </p>
      </div>
    </div>

  );
}
