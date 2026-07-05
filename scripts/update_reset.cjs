const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const modalStateTarget = `  const [showExportsModal, setShowExportsModal] = useState(false);`;
const modalStateReplacement = `  const [showExportsModal, setShowExportsModal] = useState(false);
  const [showResetDataModal, setShowResetDataModal] = useState(false);`;

content = content.replace(modalStateTarget, modalStateReplacement);

const buttonTarget = `             <button 
               onClick={async () => {
                 if (window.confirm("Are you sure you want to delete all local data? This cannot be undone.")) {
                    localStorage.clear();
                    sessionStorage.clear();
                    
                    const { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } = await import('../constants');
                    // If user is logged in, we should probably just clear local data
                    // But to prevent syncing back up an empty state immediately, 
                    // we could sign out, or we just rely on reload.
                    // The safest way to "delete all local data" without affecting cloud (if they meant local only)
                    // is to just sign out, clear storage, and reload.
                    // But the user's requirement is "delete all local data".
                    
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
                        firebaseSyncDisabled: true // Prevent pushing this empty state back to cloud just in case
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
                      window.location.reload();
                    }, 500);
                 }
               }}
               className="flex items-center justify-between p-4 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors w-full text-left cursor-pointer group"
             >`;

const buttonReplacement = `             <button 
               onClick={() => setShowResetDataModal(true)}
               className="flex items-center justify-between p-4 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors w-full text-left cursor-pointer group"
             >`;

content = content.replace(buttonTarget, buttonReplacement);

const modalEndTarget = `      <ConfirmModal
        isOpen={isDeleteModalOpen}`;

const modalEndReplacement = `      <ConfirmModal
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
      <ConfirmModal
        isOpen={isDeleteModalOpen}`;

content = content.replace(modalEndTarget, modalEndReplacement);

fs.writeFileSync('src/components/Settings.tsx', content);
console.log("Updated Reset Data with modal");
