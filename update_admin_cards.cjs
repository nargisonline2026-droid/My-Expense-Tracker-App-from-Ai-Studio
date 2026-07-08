const fs = require('fs');
const path = 'src/components/AdminPanel.tsx';
let content = fs.readFileSync(path, 'utf8');

// Update Total Users
content = content.replace(
  'bg-blue-50/80 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800',
  'bg-gradient-to-br from-[#4A1DFF] to-[#3B66FF] border-none text-white shadow-lg shadow-blue-500/30'
);
content = content.replace(
  'text-blue-700 dark:text-blue-400 font-bold',
  'text-white font-bold'
);
content = content.replace(
  'bg-blue-500/20 text-blue-600 dark:text-blue-400',
  'bg-white/20 text-white'
);
content = content.replace(
  'text-blue-800 dark:text-blue-300',
  'text-white'
);
content = content.replace(
  'text-blue-600/70 dark:text-blue-400/70',
  'text-white/80'
);

// Update Active
content = content.replace(
  'bg-emerald-50/80 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800',
  'bg-gradient-to-br from-[#00b894] to-[#00cec9] border-none text-white shadow-lg shadow-emerald-500/30'
);
content = content.replace(
  'text-emerald-700 dark:text-emerald-400 font-bold',
  'text-white font-bold'
);
content = content.replace(
  'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  'bg-white/20 text-white'
);
content = content.replace(
  'text-emerald-800 dark:text-emerald-300',
  'text-white'
);
content = content.replace(
  'text-emerald-600/70 dark:text-emerald-400/70',
  'text-white/80'
);
content = content.replace(
  'bg-emerald-500 animate-pulse',
  'bg-white animate-pulse'
);


// Update Today
content = content.replace(
  'bg-amber-50/80 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800',
  'bg-gradient-to-br from-[#f39c12] to-[#e67e22] border-none text-white shadow-lg shadow-amber-500/30'
);
content = content.replace(
  'text-amber-700 dark:text-amber-400 font-bold',
  'text-white font-bold'
);
content = content.replace(
  'bg-amber-500/20 text-amber-600 dark:text-amber-400',
  'bg-white/20 text-white'
);
content = content.replace(
  'text-amber-800 dark:text-amber-300',
  'text-white'
);
content = content.replace(
  'text-amber-600/70 dark:text-amber-400/70',
  'text-white/80'
);

// Update Admins
content = content.replace(
  'bg-indigo-50/80 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800',
  'bg-gradient-to-br from-[#6c5ce7] to-[#a29bfe] border-none text-white shadow-lg shadow-indigo-500/30'
);
content = content.replace(
  'text-indigo-700 dark:text-indigo-400 font-bold',
  'text-white font-bold'
);
content = content.replace(
  'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400',
  'bg-white/20 text-white'
);
content = content.replace(
  'text-indigo-800 dark:text-indigo-300',
  'text-white'
);
content = content.replace(
  'text-indigo-600/70 dark:text-indigo-400/70',
  'text-white/80'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Cards updated to be colorful and professional.");
