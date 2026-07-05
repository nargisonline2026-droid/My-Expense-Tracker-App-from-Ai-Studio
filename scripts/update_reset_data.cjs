const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const target = `             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />
             <button 
               onClick={() => {
                 if (window.confirm("Are you sure you want to completely reset all data? This cannot be undone.")) {
                    localStorage.clear();
                    window.location.reload();
                 }
               }}
               className="flex items-center justify-between p-4 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors w-full text-left cursor-pointer group"
             >
               <div className="flex items-center gap-3.5">
                 <div className="text-red-500 group-hover:text-red-600 transition-colors">
                   <Trash2 size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-red-600 dark:text-red-500">Reset Data</p>
                   <p className="text-[12px] text-red-500/80">Erase all transactions and data</p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-red-400 opacity-50 group-hover:opacity-100 transition-opacity" />
             </button>`;

const replacement = `             <div className="h-[1px] bg-slate-100 dark:bg-surface-800 mx-5" />
             <button 
               onClick={() => {
                 if (window.confirm("Are you sure you want to delete all local data? This cannot be undone.")) {
                    localStorage.clear();
                    window.location.reload();
                 }
               }}
               className="flex items-center justify-between p-4 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors w-full text-left cursor-pointer group"
             >
               <div className="flex items-center gap-3.5">
                 <div className="text-red-500 group-hover:text-red-600 transition-colors">
                   <Trash2 size={22} strokeWidth={2} />
                 </div>
                 <div>
                   <p className="font-bold text-[15px] text-red-600 dark:text-red-500">Reset Data</p>
                   <p className="text-[12px] text-red-500/80">Delete all local data</p>
                 </div>
               </div>
               <ChevronRight size={18} className="text-red-400 opacity-50 group-hover:opacity-100 transition-opacity" />
             </button>`;

content = content.replace(target, replacement);
fs.writeFileSync('src/components/Settings.tsx', content);
