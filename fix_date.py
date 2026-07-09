with open('src/components/About.tsx', 'r') as f:
    content = f.read()

content = content.replace("""  const currentDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });""", """  const currentDateFormatted = 'Wednesday, July 8, 2026';""")

with open('src/components/About.tsx', 'w') as f:
    f.write(content)
