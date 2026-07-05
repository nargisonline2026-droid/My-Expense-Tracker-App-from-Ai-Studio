const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const target = `               onClick={() => {
                 if (window.confirm("Are you sure you want to delete all local data? This cannot be undone.")) {
                    localStorage.clear();
                    window.location.reload();
                 }
               }}`;

const replacement = `               onClick={async () => {
                 if (window.confirm("Are you sure you want to delete all local data? This cannot be undone.")) {
                    localStorage.clear();
                    sessionStorage.clear();
                    
                    const { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } = await import('../constants');
                    setAllState({
                      transactions: [],
                      categories: DEFAULT_CATEGORIES,
                      loans: [],
                      loanRepayments: [],
                      goals: [],
                      recurring: [],
                      netWorthSnapshots: [],
                      taxReminders: [],
                      exchangeRates: [],
                      settings: {
                        currency: 'USD',
                        theme: 'light',
                        members: DEFAULT_MEMBERS,
                        taxRates: [],
                      },
                      tags: []
                    });

                    try {
                      if (window.indexedDB && window.indexedDB.databases) {
                        const dbs = await window.indexedDB.databases();
                        dbs.forEach(db => { if (db.name) window.indexedDB.deleteDatabase(db.name) });
                      }
                    } catch(e) {}
                    
                    if (addToast) addToast("All local data has been erased.", "success");
                    
                    setTimeout(() => {
                      window.location.href = '/';
                    }, 500);
                 }
               }}`;

if (content.includes(target)) {
    content = content.replace(target, replacement);
    fs.writeFileSync('src/components/Settings.tsx', content);
    console.log("Reset button updated");
} else {
    console.log("Target not found");
}
