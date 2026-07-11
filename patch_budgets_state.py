with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "const [targetCategoryId, setTargetCategoryId] = useState('');",
    "const [targetCategoryId, setTargetCategoryId] = useState('');\n  const [targetCategoryName, setTargetCategoryName] = useState('');"
)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
