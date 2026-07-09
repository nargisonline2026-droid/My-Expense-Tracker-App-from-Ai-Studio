with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace('min-h-[100dvh] w-full', 'h-[100dvh] w-full overflow-hidden')
content = content.replace('flex-1 px-4 pb-4 flex flex-col gap-2.5', 'flex-1 px-4 pb-4 flex flex-col gap-3 justify-center')
content = content.replace('gap-4 px-6 pt-4 pb-2 shrink-0', 'gap-4 px-6 pt-4 pb-2 shrink-0 h-16')

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
