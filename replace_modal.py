import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

start_marker = "      {/* Add Loan Modal */}\n      <AnimatePresence>\n        {isAddModalOpen && ("
end_marker = "        )}\n      </AnimatePresence>\n\n      {/* Repayment Modal */}"

start_idx = content.find(start_marker)
end_idx = content.find(end_marker, start_idx) + len("        )}\n      </AnimatePresence>")

if start_idx == -1 or end_idx == -1:
    print("Could not find markers.")
else:
    new_modal = """      {/* Add Loan Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white dark:bg-surface-900 w-full max-w-[400px] rounded-3xl shadow-2xl overflow-hidden flex flex-col h-auto max-h-[95vh]"
            >
              <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-surface-800">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingLoanId ? "Update Entry" : "Add Entry"}
                </h2>
                <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto scrollbar-hide">
                <form id="loan-form" onSubmit={handleAddLoan} className="space-y-3.5">
                  {/* Type Toggle */}
                  <div className="flex bg-slate-100 dark:bg-surface-800 p-1 rounded-xl w-full sm:w-72 mx-auto gap-1">
                    <button
                      type="button"
                      onClick={() => setLoanType('LENT')}
                      className={cn(
                        "flex-1 text-center py-2 rounded-lg text-sm font-medium transition-all",
                        loanType === 'LENT' ? "bg-[#10b981] text-white shadow-sm dark:bg-[#10b981]" : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                      )}
                    >
                      Receivable
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoanType('BORROWED')}
                      className={cn(
                        "flex-1 text-center py-2 rounded-lg text-sm font-medium transition-all",
                        loanType === 'BORROWED' ? "bg-rose-500 text-white shadow-sm dark:bg-rose-500" : "bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40"
                      )}
                    >
                      Payable
                    </button>
                  </div>

                  {/* Person Name */}
                  <div className="space-y-1.5 mt-4">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Person Name</label>
                    <input
                      type="text"
                      required
                      value={formPersonName}
                      onChange={e => setFormPersonName(e.target.value)}
                      placeholder="Person or Company name"
                      className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>

                  {/* Amount Value */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Amount</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                        <span className="text-slate-500 dark:text-surface-400 font-medium">
                          {getCurrencySymbol(settings.currency)}
                        </span>
                      </div>
                      <input 
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        pattern="[0-9]*"
                        required
                        placeholder="0.00"
                        className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all tabular-nums"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Note Field */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Purpose / Note (Optional)</label>
                    <input 
                      type="text"
                      value={formNotes}
                      onChange={e => setFormNotes(e.target.value)}
                      placeholder={loanType === 'LENT' ? "Why are they owing you?" : "Why are you paying?"}
                      className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>

                  {/* Date & Reminder */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Due Date</label>
                      <input 
                        type="date"
                        required
                        className="w-full bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        value={formDueDate}
                        onChange={(e) => setFormDueDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 dark:text-surface-300">Reminder</label>
                      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-300 dark:bg-surface-800 dark:border-surface-600 rounded-xl h-[42px]">
                         <span className="text-sm text-slate-700 dark:text-surface-300">Alert me</span>
                         {/* Custom Toggle Switch */}
                         <button
                             type="button"
                             onClick={() => setFormReminder(!formReminder)}
                            className={cn(
                               "w-8 h-5 rounded-full transition-colors relative shrink-0",
                               formReminder ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-600"
                            )}
                         >
                            <div className={cn(
                               "w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all shadow-sm",
                               formReminder ? "left-3.5" : "left-0.5"
                            )} />
                         </button>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl transition-colors shadow-sm active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      {editingLoanId ? 'Update Entry' : 'Add Entry'}
                    </button>
                    {editingLoanId && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoanToDelete(editingLoanId);
                          setIsDeleteModalOpen(true);
                        }}
                        className="w-full mt-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 font-medium py-2.5 rounded-xl transition-colors active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        <Trash2 size={18} />
                        Delete Entry
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>"""

    new_content = content[:start_idx] + new_modal + content[end_idx:]
    with open('src/components/LoanManager.tsx', 'w') as out_f:
        out_f.write(new_content)
    print("Replaced successfully!")
