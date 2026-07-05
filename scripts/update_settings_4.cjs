const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const headerTarget = `        {/* Header */}
        <div className="flex items-center justify-between pt-4 px-4 mb-6">
          <button className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 transition-colors">
            <Menu size={18} />
          </button>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Profile</h2>
          <button onClick={onTriggerExit} className="w-10 h-10 flex items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-500 hover:bg-rose-100 transition-colors cursor-pointer">
            <LogOut size={16} className="ml-0.5" />
          </button>
        </div>`;

content = content.replace(headerTarget, `        {/* Header (Hidden as requested) */}\n        {/* \n${headerTarget}\n        */}`);

fs.writeFileSync('src/components/Settings.tsx', content);
