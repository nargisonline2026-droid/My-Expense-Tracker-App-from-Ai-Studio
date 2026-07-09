import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

start_marker = "      {/* Receivable / Payable Summary Cards */}"
end_marker = "      <div className=\"flex flex-col gap-3 px-1\">"

start_idx = content.find(start_marker)
end_idx = content.find(end_marker, start_idx)

if start_idx == -1 or end_idx == -1:
    print("Could not find markers.")
else:
    new_cards = """      {/* Receivable / Payable Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-4 pt-4 md:px-4">
        <div 
          onClick={() => setActiveTab('LENT')}
          className={cn(
            "p-4 rounded-[20px] transition-all cursor-pointer relative overflow-hidden shadow-sm border flex flex-col justify-between min-h-[110px]",
            activeTab === 'LENT' ? "bg-[#087b50] border-[#087b50] ring-2 ring-emerald-500/20 scale-[1.02]" : "bg-[#087b50] border-[#087b50] opacity-70 hover:opacity-90"
          )}
        >
          <div className="flex items-center justify-between relative z-10 w-full">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/20 text-white">
              <ArrowUpRight size={18} strokeWidth={2.5} />
            </div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-white text-right">Receivable</p>
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-white text-[#087b50]">
                {loans.filter(l => l.type === 'LENT' && !l.isSettled).length}
              </div>
            </div>
          </div>
          <div className="relative z-10 pt-4">
            <p className="text-base md:text-lg font-black tracking-tight flex items-baseline gap-1 text-white">
              {formatCurrency(processedLoans.filter(l => l.type === 'LENT' && !l.isSettled).reduce((sum, l) => sum + l.remainingBalance, 0), settings.currency)}
            </p>
          </div>
        </div>

        <div 
          onClick={() => setActiveTab('BORROWED')}
          className={cn(
            "p-4 rounded-[20px] transition-all cursor-pointer relative overflow-hidden shadow-sm border flex flex-col justify-between min-h-[110px]",
            activeTab === 'BORROWED' ? "bg-[#ff4d79] border-[#ff4d79] ring-2 ring-rose-500/20 scale-[1.02]" : "bg-[#ff4d79] border-[#ff4d79] opacity-70 hover:opacity-90"
          )}
        >
          <div className="flex items-center justify-between relative z-10 w-full">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/20 text-white">
              <ArrowDownLeft size={18} strokeWidth={2.5} />
            </div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-white text-right">Payable</p>
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-white text-[#ff4d79]">
                {loans.filter(l => l.type === 'BORROWED' && !l.isSettled).length}
              </div>
            </div>
          </div>
          <div className="relative z-10 pt-4">
            <p className="text-base md:text-lg font-black tracking-tight flex items-baseline gap-1 text-white">
              {formatCurrency(processedLoans.filter(l => l.type === 'BORROWED' && !l.isSettled).reduce((sum, l) => sum + l.remainingBalance, 0), settings.currency)}
            </p>
          </div>
        </div>
      </div>
"""
    new_content = content[:start_idx] + new_cards + content[end_idx:]
    with open('src/components/LoanManager.tsx', 'w') as out_f:
        out_f.write(new_content)
    print("Replaced successfully!")
