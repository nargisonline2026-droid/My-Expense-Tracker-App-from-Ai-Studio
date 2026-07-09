with open('src/components/About.tsx', 'r') as f:
    content = f.read()

# Replace useApp imports and usages
content = content.replace("import { useApp } from '../contexts/AppContext';", "")
content = content.replace("  const { user, settings } = useApp();\n", "")

# Replace dynamic values with static ones
content = content.replace("""  const userName = settings.firstName || settings.lastName
    ? `${settings.firstName || ''} ${settings.lastName || ''}`.trim()
    : (user?.displayName || settings.displayName || 'Sharif Hossain');
  
  const userEmail = user?.email || 'contactforyou124@gmail.com';
  const userImage = user?.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix';""", 
"""  const userName = 'Sharif Hossain';
  const userEmail = 'contactforyou124@gmail.com';
  const userImage = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop';""")

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
