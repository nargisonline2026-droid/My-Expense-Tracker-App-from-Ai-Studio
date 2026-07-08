const fs = require('fs');
const path = 'src/components/AdminPanel.tsx';
let content = fs.readFileSync(path, 'utf8');

const mockStart = content.indexOf('    const mockUsers = [');
const mockEnd = content.indexOf('    if (!isAdmin) {', mockStart);

if (mockStart !== -1 && mockEnd !== -1) {
  content = content.substring(0, mockStart) + content.substring(mockEnd);
}

content = content.replace(/setProfiles\(mockUsers\);/g, 'setProfiles([]);');

const injectStart = content.indexOf('// Add mock users to list if real firebase has fewer than 2 items');
const injectEnd = content.indexOf('// Sort: Admin first, then by last active timestamp descending');

if (injectStart !== -1 && injectEnd !== -1) {
  content = content.substring(0, injectStart) + content.substring(injectEnd);
}

fs.writeFileSync(path, content, 'utf8');
console.log("Mock users removed");
