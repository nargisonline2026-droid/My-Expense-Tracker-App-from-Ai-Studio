with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    'className="absolute right-0 top-1/2 -translate-y-1/2 text-rose-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all p-1.5 hover:bg-rose-50 rounded-lg flex items-center justify-center -mr-2 sm:mr-0"',
    'className="absolute right-0 top-1/2 -translate-y-1/2 text-rose-400 hover:text-rose-600 md:opacity-0 md:group-hover:opacity-100 transition-all p-2 hover:bg-rose-50 rounded-lg flex items-center justify-center"'
)

content = content.replace(
    'className="flex flex-col items-end text-right shrink-0 relative group-hover:pr-8 transition-all duration-300"',
    'className="flex flex-col items-end text-right shrink-0 relative pr-6 md:pr-0 md:group-hover:pr-8 transition-all duration-300"'
)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
