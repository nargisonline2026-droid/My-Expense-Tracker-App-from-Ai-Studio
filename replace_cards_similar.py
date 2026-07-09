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
      <div className="grid grid-cols-2 gap-2 sm:gap-4 px-4 pt-6 sm:px-6 max-w-2xl mx-auto w-full">
        <div 
          onClick={() => setActiveTab('LENT')}
          className={cn(
            "bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border cursor-pointer flex flex-col justify-between transition-all",
            activeTab === 'LENT' ? "border-[#087b50] ring-1 ring-[#087b50]" : "border-surface-200 dark:border-surface-700 hover:border-[#087b50]/50"
          )}
        >
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 mb-2 sm:mb-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowUpRight size={14} className="sm:w-4 sm:h-4" strokeWidth={3} />
            </div>
            <p className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px] sm:text-sm text-right">Receivable</p>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-surface-900 dark:text-white tracking-tight truncate text-right mt-1 sm:mt-2">
            {formatCurrency(processedLoans.filter(l => l.type === 'LENT' && !l.isSettled).reduce((sum, l) => sum + l.remainingBalance, 0), settings.currency)}
          </h3>
          <p className="text-[9px] sm:text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-0.5 sm:mt-2 text-right">
            {loans.filter(l => l.type === 'LENT' && !l.isSettled).length} Records
          </p>
        </div>

        <div 
          onClick={() => setActiveTab('BORROWED')}
          className={cn(
            "bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border cursor-pointer flex flex-col justify-between transition-all",
            activeTab === 'BORROWED' ? "border-[#ff4d79] ring-1 ring-[#ff4d79]" : "border-surface-200 dark:border-surface-700 hover:border-[#ff4d79]/50"
          )}
        >
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 mb-2 sm:mb-0">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ArrowDownLeft size={14} className="sm:w-4 sm:h-4" strokeWidth={3} />
            </div>
            <p className="text-rose-600 dark:text-rose-400 font-bold text-[10px] sm:text-sm text-right">Payable</p>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-surface-900 dark:text-white tracking-tight truncate text-right mt-1 sm:mt-2">
            {formatCurrency(processedLoans.filter(l => l.type === 'BORROWED' && !l.isSettled).reduce((sum, l) => sum + l.remainingBalance, 0), settings.currency)}
          </h3>
          <p className="text-[9px] sm:text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-0.5 sm:mt-2 text-right">
            {loans.filter(l => l.type === 'BORROWED' && !l.isSettled).length} Records
          </p>
        </div>
      </div>
"""
    new_content = content[:start_idx] + new_cards + content[end_idx:]
    with open('src/components/LoanManager.tsx', 'w') as out_f:
        out_f.write(new_content)
    print("Replaced successfully!")
