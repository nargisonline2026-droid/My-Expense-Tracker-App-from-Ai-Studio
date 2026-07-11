import re

with open('src/components/Transactions.tsx', 'r') as f:
    content = f.read()

old_code = """  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = (t.notes || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (t.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (t.tags || []).some(tag => (tag || '').toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    
    let matchesYear = true;
    let matchesMonth = true;

    if (filterYear === 'all') {
      // 'all' means showing all available history, or maybe we want to limit to current year? Let's show all if 'all' is selected.
    } else {
      matchesYear = t.date.startsWith(filterYear);
      matchesMonth = filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly;
    }
    
    const matchesTag = filterTag === 'all' || (t.tags && t.tags.includes(filterTag));

    return matchesSearch && matchesType && matchesCategory && matchesYear && matchesMonth && matchesTag;
  });

  const timeframeTransactions = transactions.filter(t => {
    let matchesYear = true;
    let matchesMonth = true;

    if (filterYear === 'all') {
      matchesYear = t.date.slice(0, 4) < currentYearStr;
      matchesMonth = filterMonthOnly === 'all' || t.date.startsWith(filterMonthOnly);
    } else {
      matchesYear = t.date.startsWith(filterYear);
      matchesMonth = filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly;
    }

    return matchesYear && matchesMonth;
  });"""

new_code = """  const filteredTransactions = useMemo(() => transactions.filter(t => {
    const matchesSearch = (t.notes || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (t.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (t.tags || []).some(tag => (tag || '').toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    
    let matchesYear = true;
    let matchesMonth = true;

    if (filterYear === 'all') {
      // show all
    } else {
      matchesYear = t.date.startsWith(filterYear);
      matchesMonth = filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly;
    }
    
    const matchesTag = filterTag === 'all' || (t.tags && t.tags.includes(filterTag));

    return matchesSearch && matchesType && matchesCategory && matchesYear && matchesMonth && matchesTag;
  }), [transactions, searchTerm, filterType, filterCategory, filterYear, filterMonthOnly, filterTag]);

  const timeframeTransactions = useMemo(() => transactions.filter(t => {
    let matchesYear = true;
    let matchesMonth = true;

    if (filterYear === 'all') {
      matchesYear = t.date.slice(0, 4) < currentYearStr;
      matchesMonth = filterMonthOnly === 'all' || t.date.startsWith(filterMonthOnly);
    } else {
      matchesYear = t.date.startsWith(filterYear);
      matchesMonth = filterMonthOnly === 'all' || t.date.slice(5, 7) === filterMonthOnly;
    }

    return matchesYear && matchesMonth;
  }), [transactions, filterYear, filterMonthOnly, currentYearStr]);"""

content = content.replace(old_code, new_code)

if "import { useState, useRef" in content:
    content = content.replace("import { useState, useRef", "import { useState, useRef, useMemo")
elif "import React, { useState" in content:
    content = content.replace("import React, { useState", "import React, { useState, useMemo")
else:
    # find first import react
    content = re.sub(r"import React, { (.*?) } from 'react';", r"import React, { \1, useMemo } from 'react';", content)

with open('src/components/Transactions.tsx', 'w') as f:
    f.write(content)
