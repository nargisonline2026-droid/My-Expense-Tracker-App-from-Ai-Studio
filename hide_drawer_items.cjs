const fs = require('fs');
const path = 'src/App.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Remove Account Overview Card
const overviewStart = content.indexOf('{/* Account Overview Card */}');
const overviewEnd = content.indexOf('</div>\n              </div>', overviewStart);
if (overviewStart !== -1 && overviewEnd !== -1) {
    content = content.substring(0, overviewStart) + content.substring(overviewEnd);
}

// 2. Remove Premium Banner
const premiumStart = content.indexOf('{/* Premium Banner */}');
const premiumEnd = content.indexOf('{/* Logout Action */}', premiumStart);
if (premiumStart !== -1 && premiumEnd !== -1) {
    content = content.substring(0, premiumStart) + content.substring(premiumEnd);
}

// 3. Adjust paddings and margins to reduce space
// Profile row mb-5 -> mb-2
content = content.replace('<div className="flex items-center gap-3 mb-5">', '<div className="flex items-center gap-3 mb-2">');

// px-5 py-6 space-y-6 -> px-5 py-4 space-y-3
content = content.replace('<div className="flex-1 overflow-y-auto px-5 py-6 space-y-6 scrollbar-hide">', '<div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 scrollbar-hide">');

// mb-3 -> mb-1.5 for section titles
content = content.replace(/mb-3/g, 'mb-1.5');
content = content.replace(/py-2\.5/g, 'py-2');

fs.writeFileSync(path, content, 'utf8');
console.log("Drawer items hidden and spaces reduced successfully");
