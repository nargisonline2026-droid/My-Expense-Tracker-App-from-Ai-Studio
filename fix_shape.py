with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    '<div className="absolute top-12 -left-20 w-40 h-40 bg-[#ede7f6] dark:bg-purple-500/20 rounded-full opacity-80"></div>',
    '<div className="absolute top-12 -left-20 w-40 h-40 bg-[#e9d5ff] dark:bg-purple-500/20 rounded-full opacity-40"></div>'
)

# And make sure About is About Developer
content = content.replace('<h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About</h1>', '<h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About Developer</h1>')

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
