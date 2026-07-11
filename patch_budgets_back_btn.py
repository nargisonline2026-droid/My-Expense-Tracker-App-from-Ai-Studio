with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

old_back_btn = '           <button className="text-white hover:text-white/80 p-2 -ml-2 transition-colors">\n              <ChevronDown size={24} className="rotate-90" />\n           </button>'
new_back_btn = '           <button onClick={() => window.dispatchEvent(new CustomEvent("set-active-tab", { detail: "dashboard" }))} className="text-white hover:text-white/80 p-2 -ml-2 transition-colors cursor-pointer">\n              <ChevronDown size={24} className="rotate-90" />\n           </button>'

content = content.replace(old_back_btn, new_back_btn)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
