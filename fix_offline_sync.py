import re

with open('src/contexts/AppContext.tsx', 'r') as f:
    content = f.read()

old_auth_effect = """  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        syncProfile(u);
        enableLocalMode(false);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);"""

new_auth_effect = """  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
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
    });

    return () => unsub();
  }, []);"""

content = content.replace(old_auth_effect, new_auth_effect)

with open('src/contexts/AppContext.tsx', 'w') as f:
    f.write(content)
