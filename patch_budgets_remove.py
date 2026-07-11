with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

# 1. Back button behavior
content = content.replace(
    'window.dispatchEvent(new CustomEvent("set-active-tab", { detail: "dashboard" }))',
    'window.history.back()'
)

# 2. Remove the delete icon from budget list item
old_delete_icon_block = """                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRemoveConfirmId(cat.id);
                  }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-rose-400 hover:text-rose-600 md:opacity-0 md:group-hover:opacity-100 transition-all p-2 hover:bg-rose-50 rounded-lg flex items-center justify-center"
                  title="Remove Budget Limit"
                >
                  <Trash2 size={16} strokeWidth={2} />
                </button>"""
content = content.replace(old_delete_icon_block, '')

# Also change the padding class of its container to not leave empty space
content = content.replace(
    'className="flex flex-col items-end text-right shrink-0 relative pr-6 md:pr-0 md:group-hover:pr-8 transition-all duration-300"',
    'className="flex flex-col items-end text-right shrink-0 relative transition-all duration-300"'
)

# 3. Add Delete feature with implementation to Add Budgets Limits feature
old_modal_footer = """                {/* Footer Modal Action Buttons */}
                <div className="pt-2 flex items-center gap-3 border-t border-surface-100 dark:border-surface-800/85">
                  <button """

new_modal_footer = """                {/* Footer Modal Action Buttons */}
                <div className="pt-2 flex flex-col gap-3 border-t border-surface-100 dark:border-surface-800/85">
                  {targetCategoryId && categories.find(c => c.id === targetCategoryId)?.budget ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateCategory(targetCategoryId, { budget: 0 });
                        setIsModalOpen(false);
                      }}
                      className="w-full py-3 px-4 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-900/30 rounded-[14px] text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-sm active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Trash2 size={16} strokeWidth={2.5} /> Remove Budget Limit
                    </button>
                  ) : null}
                  <div className="flex items-center gap-3">
                  <button """

content = content.replace(old_modal_footer, new_modal_footer)

# Since we wrapped the flex items-center gap-3 in a div, we need to close it.
old_save_button = """                    Save Limit
                  </button>
                </div>
              </motion.div>"""

new_save_button = """                    Save Limit
                  </button>
                  </div>
                </div>
              </motion.div>"""

content = content.replace(old_save_button, new_save_button)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
