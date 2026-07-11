import re

with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

# Replace custom dropdown with an input + datalist
old_dropdown = content[content.find('{/* Custom Target Category Select Dropdown */}'):content.find('</AnimatePresence>') + len('</AnimatePresence>')]

new_dropdown = """{/* Custom Target Category Select Dropdown */}
                  <div className="space-y-1.5 relative">
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 block pl-1">
                      Target Category
                    </label>
                    <input
                      type="text"
                      list="budget-categories-list"
                      placeholder="Type or select category"
                      value={targetCategoryName}
                      onChange={(e) => {
                        setTargetCategoryName(e.target.value);
                        const matched = categories.find(c => c.name.toLowerCase() === e.target.value.toLowerCase());
                        if (matched) setTargetCategoryId(matched.id);
                        else setTargetCategoryId('');
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl text-sm font-bold text-surface-900 dark:text-white shadow-sm focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
                    />
                    <datalist id="budget-categories-list">
                      {categories.filter(c => c.name !== 'Income').map(c => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>"""

print(len(old_dropdown))
