const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const target = `        </AnimatePresence>
      </div>
    );
  }

  return (`;

const replacement = `        </AnimatePresence>

        {/* Main View Reset Data Modal */}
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
    );
  }

  return (`;

if (content.includes(target)) {
    content = content.replace(target, replacement);
    fs.writeFileSync('src/components/Settings.tsx', content);
    console.log("Updated Reset Data modal in main view");
} else {
    console.log("Target not found");
}
