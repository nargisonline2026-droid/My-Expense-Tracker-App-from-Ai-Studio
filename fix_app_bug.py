import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# The block to move
block_to_move = """  // Back button interception for Android/PWA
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
  }, [activeTab, isGlobalModalOpen, addToast]);"""

# Replace in content (removing it from current location)
content = content.replace(block_to_move, "")

# Find position to insert (after useState declarations)
insert_point = "  const [showBypass, setShowBypass] = useState(false);"

# But notice that in the effect, 'home' is used. The default tab is 'dashboard' not 'home'.
# Let's fix that too.
fixed_block = block_to_move.replace("'home'", "'dashboard'")

content = content.replace(insert_point, insert_point + "\n\n" + fixed_block)

with open('src/App.tsx', 'w') as f:
    f.write(content)
