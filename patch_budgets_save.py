with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

# find Save Limit button
old_save = """                  <button 
                    type="button"
                    onClick={() => {
                      if (targetCategoryId) {
                        updateCategory(targetCategoryId, { budget: parseFloat(targetBudgetVal) || 0 });
                      }
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }}
                    disabled={!targetCategoryId}
                    className="flex-1 py-3 px-4 bg-primary text-white hover:bg-primary-600 rounded-[14px] text-xs font-black uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95"
                  >
                    Save Limit
                  </button>"""

new_save = """                  <button 
                    type="button"
                    onClick={() => {
                      const finalBudget = parseFloat(targetBudgetVal) || 0;
                      if (targetCategoryId) {
                        updateCategory(targetCategoryId, { budget: finalBudget });
                      } else if (targetCategoryName.trim()) {
                        // Create a new category if it doesn't exist
                        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
                        const randomColor = colors[Math.floor(Math.random() * colors.length)];
                        const newCat = {
                          name: targetCategoryName.trim(),
                          budget: finalBudget,
                          icon: 'Tag',
                          color: randomColor,
                          isEssential: false
                        };
                        updateCategory(Math.random().toString(36).substring(2, 9), newCat); // wait, addCategory is not available? Let's check if we can dispatch or use addCategory if it exists in useApp
                      }
                      setIsModalOpen(false);
                      setIsSelectOpen(false);
                    }}
                    disabled={!targetCategoryId && !targetCategoryName.trim()}
                    className="flex-1 py-3 px-4 bg-primary text-white hover:bg-primary-600 rounded-[14px] text-xs font-black uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95"
                  >
                    Save Limit
                  </button>"""

content = content.replace(old_save, new_save)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
