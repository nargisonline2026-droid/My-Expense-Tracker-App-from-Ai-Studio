import re

with open('src/components/Settings.tsx', 'r') as f:
    content = f.read()

# change the state type to include 'about'
content = content.replace(
    "useState<'main' | 'legacy'>('main');",
    "useState<'main' | 'legacy' | 'about'>('main');"
)

# replace the Version button
old_button = """             <button className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div>
                 <p className="font-bold text-[15px] text-slate-900 dark:text-white">Version</p>
                 <p className="text-[12px] text-slate-500">11.3</p>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>"""

new_button = """             <button onClick={() => setSettingsView('about')} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-surface-800 transition-colors w-full text-left cursor-pointer">
               <div>
                 <p className="font-bold text-[15px] text-slate-900 dark:text-white">About</p>
               </div>
               <ChevronRight size={18} className="text-slate-400" />
             </button>"""

content = content.replace(old_button, new_button)

# Also import About component
if 'import About from' not in content:
    content = content.replace("import { useApp } from '../contexts/AppContext';", "import { useApp } from '../contexts/AppContext';\nimport About from './About';")

# Add the About view
about_render = """
  if (settingsView === 'about') {
    return <About onBack={() => setSettingsView('main')} />;
  }
"""
content = content.replace("if (settingsView === 'legacy') {", about_render + "\n  if (settingsView === 'legacy') {")

with open('src/components/Settings.tsx', 'w') as f:
    f.write(content)

print("Settings updated")
