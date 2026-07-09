import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    '<div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">',
    """<motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          >"""
)

content = content.replace(
    '          </div>\n        )}\n      </AnimatePresence>',
    '          </motion.div>\n        )}\n      </AnimatePresence>'
)

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)
print("Fixed modal background!")
