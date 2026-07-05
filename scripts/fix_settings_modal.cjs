const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const target = `      </div>
    );
        {/* Main View Reset Data Modal */}`;

const replacement = `        {/* Main View Reset Data Modal */}
        <ConfirmModal
          isOpen={showResetDataModal}
          title="Reset Data"
          message="Are you sure you want to delete all local data? This cannot be undone."
          confirmText="Reset All Data"
          onConfirm={async () => {
            localStorage.clear();
            sessionStorage.clear();
            
            const { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } = await import('../constants');
            
            try {
              const { getAuth, signOut } = await import('firebase/auth');
              const auth = getAuth();
              if (auth.currentUser) {
                 await signOut(auth);
              }
            } catch(e) {}
            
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
                firebaseSyncDisabled: true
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
            setShowResetDataModal(false);
            
            setTimeout(() => {
              window.location.reload();
            }, 500);
          }}
          onCancel={() => setShowResetDataModal(false)}
        />
      </div>
    );`;

// First we need to remove the broken one.
const brokenTargetStart = `    );
        {/* Main View Reset Data Modal */}`;
const brokenTargetEnd = `          onCancel={() => setShowResetDataModal(false)}
        />
  }`;

if (content.includes(brokenTargetStart)) {
  const startIndex = content.indexOf(brokenTargetStart);
  const endIndex = content.indexOf(brokenTargetEnd, startIndex) + brokenTargetEnd.length;
  
  if (startIndex !== -1 && endIndex !== -1) {
    const before = content.slice(0, startIndex);
    const after = content.slice(endIndex - 3); // keep '  }'
    
    // Instead of completely manual, let's just use string replace using regex.
    const re = /\n\s*\);\n\s*\{\/\* Main View Reset Data Modal \*\/\}(.|\n)*?onCancel=\{.*?\}\n\s*\/>/m;
    const match = content.match(re);
    
    if (match) {
        const toReplace = match[0];
        const innerCode = toReplace.replace(/\n\s*\);\n/, '\n'); // remove the wrongly placed );
        content = content.replace(toReplace, innerCode + '\n      </div>\n    );');
        fs.writeFileSync('src/components/Settings.tsx', content);
        console.log('Fixed syntax error');
    } else {
        console.log('Regex did not match');
    }
  }
}

