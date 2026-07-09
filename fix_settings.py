with open('src/components/Settings.tsx', 'r') as f:
    content = f.read()

old_btn = """             <button onClick={() => setSettingsView('about')} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div>
                 <p className="font-bold text-[15px] text-slate-900 dark:text-white">About Developer</p>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>"""

new_btn = """             {/* Hidden About Developer as requested */}
             <button className="hidden items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div>
                 <p className="font-bold text-[15px] text-slate-900 dark:text-white">About Developer</p>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>

             {/* New Developer button */}
             <button onClick={() => setSettingsView('about')} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <p className="font-bold text-[15px] text-slate-900 dark:text-white">Developer</p>
               <ChevronRight size={18} className="text-slate-400" />
             </button>"""

content = content.replace(old_btn, new_btn)

with open('src/components/Settings.tsx', 'w') as f:
    f.write(content)
