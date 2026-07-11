with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

# Replace <div className="flex flex-col gap-0 px-6 max-w-2xl mx-auto mt-4 pb-20">
# with <div className="flex flex-col gap-3 px-4 md:px-6 max-w-2xl mx-auto mt-4 pb-20">
content = content.replace(
    'className="flex flex-col gap-0 px-6 max-w-2xl mx-auto mt-4 pb-20"',
    'className="flex flex-col gap-2.5 sm:gap-3 px-4 sm:px-6 max-w-2xl mx-auto mt-4 pb-20"'
)

# Replace className="bg-white p-4 transition-all group flex items-start justify-between gap-4 cursor-pointer"
# with className="group p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex items-center justify-between gap-3 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden"
content = content.replace(
    'className="bg-white p-4 transition-all group flex items-start justify-between gap-4 cursor-pointer"',
    'className="group p-3 sm:p-4 transition-all bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 hover:border-primary/30 dark:hover:border-primary/40 flex items-start justify-between gap-4 shadow-sm rounded-2xl cursor-pointer relative overflow-hidden"'
)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
