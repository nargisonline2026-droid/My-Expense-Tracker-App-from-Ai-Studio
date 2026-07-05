const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const modalStr = `        {/* Main View Reset Data Modal */}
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
        />`;

const lines = content.split(/\r?\n/);
let insertIdx = -1;
for(let i = 0; i < lines.length; i++) {
  if (lines[i].includes('if (settingsView === \'main\') {')) {
     // start of main
  }
  if (lines[i] === '  return (' && lines[i+1].includes('<div id="settings-view"')) {
     insertIdx = i - 2; // Before the closing } of main view
     break;
  }
}

if (insertIdx !== -1) {
   lines.splice(insertIdx, 0, modalStr);
   fs.writeFileSync('src/components/Settings.tsx', lines.join('\n'));
   console.log("Updated Reset Data modal in main view");
} else {
   console.log("Could not find insertion point.");
}

