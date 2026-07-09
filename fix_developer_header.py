with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    '<h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About</h1>',
    '<h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white leading-tight">About Developer</h1>'
)

content = content.replace(
    '<p className="text-[12px] text-slate-500 font-medium mt-0.5">{currentDateFormatted}</p>',
    '<button onClick={onBack} className="text-[13px] text-slate-500 font-medium mt-0.5 hover:text-[#7c3aed] transition-colors cursor-pointer block text-left">Back to Profile</button>'
)

content = content.replace("  const currentDateFormatted = 'Wednesday, July 8, 2026';\n", "")

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
