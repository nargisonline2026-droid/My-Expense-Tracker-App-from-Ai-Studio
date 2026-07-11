import re

with open('src/contexts/AppContext.tsx', 'r') as f:
    content = f.read()

old_code = """    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        syncProfile(u);
        enableLocalMode(false);
      }
      setLoading(false);
    });"""

new_code = """    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const wasLocal = window.localStorage.getItem('isLocalMode') === 'true';
        if (wasLocal) {
          try {
            const currentState = StorageService.load();
            await pushLocalDataToFirebase(u.uid, currentState);
          } catch (e) {
            console.error("Failed to sync offline data to cloud during login:", e);
          }
        }
        syncProfile(u);
        enableLocalMode(false);
      }
      setUser(u);
      setLoading(false);
    });"""

content = content.replace(old_code, new_code)

with open('src/contexts/AppContext.tsx', 'w') as f:
    f.write(content)
