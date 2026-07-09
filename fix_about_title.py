with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    '<h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About Developer</h1>',
    '<h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About</h1>'
)

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
