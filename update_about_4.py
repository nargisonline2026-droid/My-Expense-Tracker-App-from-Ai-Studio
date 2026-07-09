with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "const userImage = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=dc2626&top=shortHairShortFlat&facialHair=beardLight';",
    "const userImage = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver&backgroundColor=b91c1c&top=shortHairShortFlat&facialHair=none&clothing=blazerAndShirt';"
)

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
