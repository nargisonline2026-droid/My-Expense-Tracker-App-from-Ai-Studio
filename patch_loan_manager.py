import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

# 1. Change "Pay" and "Repayment" buttons to "Record Repayment"
# In compact card:
content = content.replace("              Pay\n            </button>", "              Record Repayment\n            </button>")
# In normal card:
content = content.replace("            Repayment\n          </button>", "            Record Repayment\n          </button>")

# 2. Update the amount field in the Repayment Modal to match the Update Entry form's amount field.
old_repayment_amount_field = """                  <div className="space-y-1.5">
                    <p className="text-[9px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest px-0.5">Amount to record</p>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center pr-3 border-r border-surface-300 dark:border-surface-400/25 pointer-events-none h-6">
                        <span className="text-primary dark:text-primary font-black text-lg sm:text-xl">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        autoFocus
                        value={repaymentAmount}
                        onChange={(e) => setRepaymentAmount(e.target.value)}
                        required
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        pattern="[0-9]*"
                        placeholder="0.00"
                        className="w-full bg-white dark:bg-surface-200 border border-surface-300 dark:border-surface-400/25 rounded-2xl pl-16 pr-4 py-3 text-xl sm:text-2xl font-black text-surface-900 dark:text-surface-900 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all tabular-nums placeholder:text-surface-400 dark:placeholder:text-surface-500 outline-none"
                      />
                    </div>
                  </div>"""

new_repayment_amount_field = """                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Amount</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                        <span className="text-slate-500 dark:text-surface-400 font-bold text-sm">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        autoFocus
                        required
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        placeholder="0.00"
                        className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all tabular-nums"
                        value={repaymentAmount}
                        onChange={(e) => setRepaymentAmount(e.target.value)}
                      />
                    </div>
                  </div>"""

content = content.replace(old_repayment_amount_field, new_repayment_amount_field)

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)
