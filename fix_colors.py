with open('src/components/About.tsx', 'r') as f:
    content = f.read()

# Remove UFTB
content = content.replace(
    '<p className="text-[15px] font-bold text-[#7c3aed] dark:text-[#a78bfa] relative z-10 mb-5">UFTB</p>',
    ''
)

# Replace badges
content = content.replace(
    '<span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Innovator</span>',
    '<span className="text-[13px] font-semibold text-indigo-600 dark:text-indigo-400">Innovator</span>'
)
content = content.replace(
    '<span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Developer</span>',
    '<span className="text-[13px] font-semibold text-fuchsia-600 dark:text-fuchsia-400">Developer</span>'
)
content = content.replace(
    '<span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Learner</span>',
    '<span className="text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">Learner</span>'
)

# Replace YouTube link wrapper
yt_old = '<div className="flex items-center justify-between group cursor-pointer">'
yt_new = '<a href="https://www.youtube.com/@uniquetpoint" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between group cursor-pointer w-full">'
content = content.replace(yt_old, yt_new)

yt_end_old = '<ExternalLink size={20} className="text-[#7c3aed] opacity-70 group-hover:opacity-100 transition-opacity" strokeWidth={1.5} />\n        </div>'
yt_end_new = '<ExternalLink size={20} className="text-[#7c3aed] opacity-70 group-hover:opacity-100 transition-opacity" strokeWidth={1.5} />\n        </a>'
content = content.replace(yt_end_old, yt_end_new)

# Update image (since I can't generate one, I'll use a placeholder that vaguely matches or just change to dicebear vector style or similar. Actually let's use a nice vector placeholder)
content = content.replace(
    "const userImage = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop';",
    "const userImage = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sharif&backgroundColor=b91c1c';"
)


with open('src/components/About.tsx', 'w') as f:
    f.write(content)
