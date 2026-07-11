with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "const [removeConfirmId, setRemoveConfirmId] = useState<string | null>(null);",
    ""
)

# Remove the ConfirmModal for removeConfirmId
start_idx = content.find('<ConfirmModal')
end_idx = content.find('/>', start_idx) + 2

if start_idx != -1:
    content = content[:start_idx] + content[end_idx:]

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
