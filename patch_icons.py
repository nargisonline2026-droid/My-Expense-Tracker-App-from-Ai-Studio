with open('src/components/Budgets.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "import { TrendingUp, Edit2, Check, X, Filter, Plus, ChevronDown, AlertCircle, Sparkles } from 'lucide-react';",
    "import { TrendingUp, Edit2, Check, X, Filter, Plus, ChevronDown, ChevronLeft, AlertCircle, Sparkles, Trash2 } from 'lucide-react';"
)

content = content.replace(
    '<ChevronDown size={24} className="rotate-90" />',
    '<ChevronLeft size={24} />'
)

content = content.replace(
    '<X size={14} strokeWidth={2.5} />',
    '<Trash2 size={16} strokeWidth={2} />'
)

with open('src/components/Budgets.tsx', 'w') as f:
    f.write(content)
