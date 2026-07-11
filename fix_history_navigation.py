import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# I will find the activeTab setter and the popstate listener and refine them.
# The popstate listener is already there. Let's replace the whole popstate block with a better one.

old_block = """  // Back button interception for Android/PWA
  useEffect(() => {
    let lastBackPressTime = 0;
    
    const handlePopState = (event: PopStateEvent) => {
      // If modal is open, we can close it instead
      if (isGlobalModalOpen) {
        setIsGlobalModalOpen(false);
        window.history.pushState(null, '', window.location.pathname);
        return;
      }
      if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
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
  }, [activeTab, isGlobalModalOpen, addToast]);"""

new_block = """  // Back button interception and history navigation for Android/PWA
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (isGlobalModalOpen) {
        setIsGlobalModalOpen(false);
        // Push state again so the back button is intercepted again
        window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        return;
      }
      if (isExitModalOpen) {
        setIsExitModalOpen(false);
        window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        return;
      }
      if (isSwitchAccountModalOpen) {
        setIsSwitchAccountModalOpen(false);
        window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        return;
      }
      
      if (event.state && event.state.tab) {
         if (event.state.tab !== activeTab) {
             setActiveTab(event.state.tab);
         }
      } else {
        if (activeTab !== 'dashboard') {
          setActiveTab('dashboard');
        } else {
          // Check for double tap to exit
          const currentTime = new Date().getTime();
          const lastBackPressTime = parseInt(sessionStorage.getItem('lastBackPressTime') || '0');
          const timeDiff = currentTime - lastBackPressTime;
          
          if (timeDiff < 2000) {
            // Let it exit
            window.history.go(-2); 
          } else {
            sessionStorage.setItem('lastBackPressTime', currentTime.toString());
            addToast('Tap back again to exit', 'info');
            window.history.pushState({ tab: 'dashboard' }, '', window.location.pathname);
          }
        }
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [activeTab, isGlobalModalOpen, isExitModalOpen, isSwitchAccountModalOpen, addToast]);

  // Initial history state
  useEffect(() => {
    if (!window.history.state || !window.history.state.tab) {
      window.history.replaceState({ tab: activeTab }, '', window.location.pathname);
    }
  }, []);

  const handleTabChange = (tab: Tab) => {
    if (tab !== activeTab) {
      setActiveTab(tab);
      window.history.pushState({ tab }, '', window.location.pathname);
    }
  };
"""

content = content.replace(old_block, new_block)

# Replace all occurrences of setActiveTab(x) with handleTabChange(x) in the JSX
# Be careful not to replace the useState setter declaration or the internal calls in the effect.
# The internal calls in the popstate handler are setActiveTab('dashboard') or setActiveTab(event.state.tab).
# That is fine. We want to replace it in the UI button onClick handlers.

# Find the onClick handlers
content = re.sub(r'onClick=\{\(\) => \{\s*setActiveTab\((.*?)\);\s*\}\}', r'onClick={() => handleTabChange(\1)}', content)
content = re.sub(r'setActiveTab\(([^)]+)\)', lambda m: m.group(0) if "setActiveTab" in m.group(0) and ("setActiveTab(event.state.tab)" in m.group(0) or "setActiveTab('dashboard')" in m.group(0) or "useState" in m.group(0)) else f'handleTabChange({m.group(1)})', content)

# But wait, `handleTabChange` is defined AFTER `activeTab`.
# Actually it's better if `handleTabChange` is defined where `setActiveTab` is used.
with open('src/App.tsx', 'w') as f:
    f.write(content)
