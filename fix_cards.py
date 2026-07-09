import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

# Replace Receivable card
content = content.replace(
    'className={cn(\n            "bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border cursor-pointer flex flex-col justify-between transition-all",\n            activeTab === \'LENT\' ? "border-[#087b50] ring-1 ring-[#087b50]" : "border-surface-200 dark:border-surface-700 hover:border-[#087b50]/50"\n          )}',
    'className={cn(\n            "rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border cursor-pointer flex flex-col justify-between transition-all",\n            activeTab === \'LENT\' ? "bg-emerald-50 dark:bg-emerald-900/30 border-[#087b50] ring-1 ring-[#087b50]" : "bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 hover:border-[#087b50]/50"\n          )}'
)

# Replace Payable card
content = content.replace(
    'className={cn(\n            "bg-white dark:bg-surface-800 rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border cursor-pointer flex flex-col justify-between transition-all",\n            activeTab === \'BORROWED\' ? "border-[#ff4d79] ring-1 ring-[#ff4d79]" : "border-surface-200 dark:border-surface-700 hover:border-[#ff4d79]/50"\n          )}',
    'className={cn(\n            "rounded-xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_8px_30px_-5px_rgba(0,0,0,0.1)] border cursor-pointer flex flex-col justify-between transition-all",\n            activeTab === \'BORROWED\' ? "bg-rose-50 dark:bg-rose-900/30 border-[#ff4d79] ring-1 ring-[#ff4d79]" : "bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 hover:border-[#ff4d79]/50"\n          )}'
)

# Remove truncate
content = content.replace('tracking-tight truncate text-right', 'tracking-tight text-right break-all')

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)

print("Fixed")
