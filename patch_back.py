with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    'window.history.back()',
    "window.history.length > 2 ? window.history.back() : window.dispatchEvent(new CustomEvent('set-active-tab', { detail: 'dashboard' }))"
)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
