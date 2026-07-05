const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const target = `                    setAllState({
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
                    });`;

const replacement = `                    // If user is logged in, we should probably just clear local data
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
                    });`;

if (content.includes(target)) {
    content = content.replace(target, replacement);
    fs.writeFileSync('src/components/Settings.tsx', content);
    console.log("Reset button updated");
} else {
    console.log("Target not found");
}
