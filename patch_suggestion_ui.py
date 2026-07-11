import re

with open('src/components/TransactionModal.tsx', 'r') as f:
    content = f.read()

# Disable suggested category UI popup completely just to be safe
old_ui = """                  <AnimatePresence>
                    {suggestedCategory && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.9, x: 20 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.9, x: 20 }}
                        type="button"
                        onClick={handleAcceptSuggestion}
                        className="text-[10px] font-bold text-white bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 px-2 py-1 rounded-md flex items-center gap-1 shadow-sm transition-colors"
                      >
                        <Sparkles size={10} className="text-blue-100" />
                        <span>Apply: {suggestedCategory}</span>
                      </motion.button>
                    )}
                  </AnimatePresence>"""

new_ui = """                  {/* <AnimatePresence>
                    {suggestedCategory && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.9, x: 20 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.9, x: 20 }}
                        type="button"
                        onClick={handleAcceptSuggestion}
                        className="text-[10px] font-bold text-white bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 px-2 py-1 rounded-md flex items-center gap-1 shadow-sm transition-colors"
                      >
                        <Sparkles size={10} className="text-blue-100" />
                        <span>Apply: {suggestedCategory}</span>
                      </motion.button>
                    )}
                  </AnimatePresence> */}"""

content = content.replace(old_ui, new_ui)

with open('src/components/TransactionModal.tsx', 'w') as f:
    f.write(content)
