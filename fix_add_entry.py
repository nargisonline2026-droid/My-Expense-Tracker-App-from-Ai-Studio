import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

# Replace title
content = content.replace(
    '{editingLoanId ? "Update Entry" : "Add Entry"}',
    '{editingLoanId ? "Update Entry" : loanType === \'LENT\' ? "Receivable Entry" : "Payable Entry"}'
)

# Replace button content
content = content.replace(
    '{editingLoanId ? \'Update Entry\' : \'Add Entry\'}',
    '{editingLoanId ? \'Update Entry\' : loanType === \'LENT\' ? \'Receivable Entry\' : \'Payable Entry\'}'
)

# Replace button classes
old_btn_class = 'className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl transition-colors shadow-sm active:scale-[0.98] flex items-center justify-center gap-2"'
new_btn_class = '''className={cn(
                      "w-full text-white font-medium py-2.5 rounded-xl transition-colors shadow-sm active:scale-[0.98] flex items-center justify-center gap-2",
                      loanType === 'LENT' ? "bg-[#087b50] hover:bg-[#087b50]/90" : "bg-[#ff4d79] hover:bg-[#ff4d79]/90"
                    )}'''

content = content.replace(old_btn_class, new_btn_class)

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)

print("Add entry fixed!")
