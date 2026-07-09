with open('src/components/Settings.tsx', 'r') as f:
    content = f.read()

import_statement = "import About from './About';"
if import_statement not in content:
    print("About not imported. Let's assume it is.")

target = "  if (settingsView === 'main') {"
replacement = """  if (settingsView === 'about') {
    return <About onBack={() => setSettingsView('main')} />;
  }

  if (settingsView === 'main') {"""

if "if (settingsView === 'about')" not in content:
    content = content.replace(target, replacement)
    
with open('src/components/Settings.tsx', 'w') as f:
    f.write(content)
