import re

with open('src/components/About.tsx', 'r') as f:
    content = f.read()

# Replace image
content = re.sub(
    r"const userImage = '[^']+';",
    "const userImage = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=dc2626&top=shortHairShortFlat&facialHair=beardLight';",
    content
)

# Make responsive: use min-h-[100dvh] with w-full, let it scroll if needed, or if they want static without scrolling, we should use h-[100dvh] overflow-y-auto. Let's use min-h-[100dvh] and padding to make it fit nicely.
content = content.replace('min-h-[100dvh]', 'min-h-[100dvh] w-full')
content = content.replace('text-[20px]', 'text-[18px]')
content = content.replace('text-[15px]', 'text-[14px]')
content = content.replace('text-[13px]', 'text-[12px]')
content = content.replace('text-[14px]', 'text-[13px]')
content = content.replace('w-[84px] h-[84px]', 'w-[72px] h-[72px]')
content = content.replace('gap-3', 'gap-2.5')
content = content.replace('p-5 shrink-0', 'p-4 shrink-0')
content = content.replace('pt-5 pb-5 px-5', 'pt-4 pb-4 px-4')
content = content.replace('mb-3', 'mb-2')
content = content.replace('mb-4', 'mb-3')

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
