import re

with open('src/components/Transactions.tsx', 'r') as f:
    content = f.read()

old_card = "function TransactionCard({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete, isCompact }: any) {"
new_card = "const TransactionCard = React.memo(function TransactionCard({ transaction: t, settings, categories, isSelected, onSelect, onEdit, onDelete, isCompact }: any) {"

content = content.replace(old_card, new_card)

# need to close it with }) at the end if it's not closed.
# The component ends at the very end of the file most likely.
# Let's find the end of the file.
lines = content.split('\n')
for i in range(len(lines)-1, -1, -1):
    if lines[i].startswith('}'):
        lines[i] = '});'
        break

content = '\n'.join(lines)

with open('src/components/Transactions.tsx', 'w') as f:
    f.write(content)
