with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "const userImage = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sharif&backgroundColor=b91c1c';",
    "const userImage = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=256&h=256&auto=format&fit=crop';"
)

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
