import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add a useEffect for double-tap back to exit
double_tap_effect = """
  // Back button interception for Android/PWA
  useEffect(() => {
    let lastBackPressTime = 0;
    
    const handlePopState = (event: PopStateEvent) => {
      // If modal is open, we can close it instead
      if (isGlobalModalOpen) {
        setIsGlobalModalOpen(false);
        window.history.pushState(null, '', window.location.pathname);
        return;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        window.history.pushState(null, '', window.location.pathname);
        return;
      }

      const currentTime = new Date().getTime();
      const timeDiff = currentTime - lastBackPressTime;
      
      if (timeDiff < 2000) {
        // Allow exit
        window.history.back(); // Or we can let it drop, but default is already prevented if we pushed state.
        // Actually, to let it exit, we should go back two steps if we pushed one, but if we don't push, it will exit naturally.
      } else {
        lastBackPressTime = currentTime;
        addToast('Tap back again to exit', 'info');
        window.history.pushState(null, '', window.location.pathname);
      }
    };

    window.history.pushState(null, '', window.location.pathname);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [activeTab, isGlobalModalOpen, addToast]);
"""

# Find a good place to insert this effect. Right after `const { user ... } = useApp();`
insert_idx = content.find('const { user,')
if insert_idx != -1:
    end_of_line = content.find(';', insert_idx) + 1
    content = content[:end_of_line] + "\n" + double_tap_effect + content[end_of_line:]

with open('src/App.tsx', 'w') as f:
    f.write(content)
