import re

with open('src/components/About.tsx', 'r') as f:
    content = f.read()

# Update colors from indigo to purple
content = content.replace('text-indigo-600', 'text-purple-600')
content = content.replace('text-indigo-500', 'text-purple-600')
content = content.replace('text-indigo-400', 'text-purple-400')
content = content.replace('bg-indigo-50', 'bg-purple-50')
content = content.replace('bg-indigo-900/30', 'bg-purple-900/30')
content = content.replace('bg-indigo-800', 'bg-purple-800')
content = content.replace('bg-indigo-200', 'bg-purple-200')

# Make Menu icon thinner (stroke 2 instead of 2.5) or slightly larger if needed
content = content.replace('<Menu size={28} strokeWidth={2.5} />', '<Menu size={32} strokeWidth={2} />')

# Profile Card tweaks
content = content.replace(
    'bg-gradient-to-br from-indigo-50 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30',
    'bg-gradient-to-br from-[#f3f0ff] to-[#e9e3ff] dark:from-purple-900/30 dark:to-purple-900/10'
)

# Shapes tweaks
content = content.replace(
    'bg-[#d1c4e9] dark:bg-purple-500/20 rounded-full opacity-50',
    'bg-[#d8b4fe] dark:bg-purple-500/20 rounded-full opacity-40'
)
content = content.replace(
    'bg-[#ede7f6] dark:bg-indigo-500/20 rounded-full opacity-80',
    'bg-[#e9d5ff] dark:bg-purple-500/20 rounded-full opacity-40'
)

# Dots tweaks
content = content.replace(
    'absolute bottom-4 left-4 grid grid-cols-4 gap-2 opacity-20',
    'absolute bottom-8 left-8 grid grid-cols-4 gap-2.5 opacity-30'
)

# Text and spacing in Profile Card
content = content.replace('mb-6">{userName}</h2>', 'mb-2">{userName}</h2>')

# Remove borders from App Information box and Details box to make it softer
content = content.replace(
    'border border-slate-100 dark:border-surface-800 p-2',
    'border border-slate-50 dark:border-surface-800 p-2'
)
content = content.replace(
    'border border-slate-100 dark:border-surface-800 p-5',
    'border border-slate-50 dark:border-surface-800 p-5'
)

# Make the detail text slightly larger if needed, actually text-[14px] is fine.
content = content.replace('border-slate-50', 'border-slate-100')

with open('src/components/About.tsx', 'w') as f:
    f.write(content)

print("Design updated")
