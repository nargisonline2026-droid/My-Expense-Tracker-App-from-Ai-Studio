import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    'text-sm sm:text-base font-bold text-surface-900 dark:text-white tracking-tight truncate text-right mt-1 sm:mt-2',
    'text-sm sm:text-sm font-bold text-surface-900 dark:text-white tracking-tight truncate text-right mt-1 sm:mt-2'
)

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)

print("Size fixed")
