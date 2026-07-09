with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    '<div className="absolute -top-12 -right-12 w-40 h-40 bg-purple-200/60 dark:bg-purple-500/20 rounded-full blur-xl"></div>',
    '<div className="absolute -top-16 -right-8 w-48 h-48 bg-[#d1c4e9] dark:bg-purple-500/20 rounded-full opacity-50"></div>'
)

content = content.replace(
    '<div className="absolute top-10 -left-16 w-32 h-32 bg-indigo-200/60 dark:bg-indigo-500/20 rounded-full blur-xl"></div>',
    '<div className="absolute top-12 -left-20 w-40 h-40 bg-[#ede7f6] dark:bg-indigo-500/20 rounded-full opacity-80"></div>'
)

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
