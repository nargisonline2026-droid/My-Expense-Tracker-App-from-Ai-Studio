with open('src/components/About.tsx', 'r') as f:
    content = f.read()

# Update avatar
content = content.replace(
    "const userImage = 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?q=80&w=256&h=256&auto=format&fit=crop';",
    "const userImage = 'https://api.dicebear.com/7.x/adventurer/svg?seed=Jack&backgroundColor=b91c1c';"
)

# Make responsive, minimize space to avoid scrolling
content = content.replace('h-[100dvh] overflow-hidden', 'min-h-[100dvh]')
content = content.replace('flex-1 overflow-y-auto px-4 pb-6 flex flex-col gap-4', 'flex-1 px-4 pb-4 flex flex-col gap-3')
content = content.replace('pt-6 pb-6 px-6', 'pt-5 pb-5 px-5')
content = content.replace('gap-4 px-6 pt-6 pb-2', 'gap-4 px-6 pt-4 pb-2')

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
