const fs = require('fs');
const path = 'src/components/AdminPanel.tsx';
let content = fs.readFileSync(path, 'utf8');

// The main wrapper already has h-full min-h-full flex flex-col from previous edit
// Now, let's find the table wrapper:
// <div className="overflow-hidden rounded-3xl border border-surface-200/60 bg-white dark:bg-surface-100 shadow-sm transition-all">
// <div className="overflow-x-auto">

content = content.replace(
  '<div className="overflow-hidden rounded-3xl border border-surface-200/60 bg-white dark:bg-surface-100 shadow-sm transition-all">',
  '<div className="overflow-hidden rounded-3xl border border-surface-200/60 bg-white dark:bg-surface-100 shadow-sm transition-all flex-1 flex flex-col min-h-[300px]">'
);

content = content.replace(
  '<div className="overflow-x-auto">',
  '<div className="overflow-auto flex-1">'
);

// We should also make sure the table's header is sticky
content = content.replace(
  '<thead',
  '<thead className="sticky top-0 z-10"'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Made table flex-1 and scrollable");
