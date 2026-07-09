import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

summary_memo = """  const summaryTotals = useMemo(() => {
    let lentTotal = 0;
    let borrowedTotal = 0;
    
    loans.forEach(loan => {
      if (!loan.isSettled) {
        const repayments = loanRepayments.filter(r => r.loanId === loan.id);
        const totalRepaid = repayments.reduce((sum, r) => sum + r.amount, 0);
        const remainingBalance = loan.totalAmount - totalRepaid;
        if (loan.type === 'LENT') {
          lentTotal += remainingBalance;
        } else {
          borrowedTotal += remainingBalance;
        }
      }
    });

    return { LENT: lentTotal, BORROWED: borrowedTotal };
  }, [loans, loanRepayments]);

  // Loan Processing"""

content = content.replace('  // Loan Processing', summary_memo)

# Update the card jsx
content = content.replace(
    '{formatCurrency(processedLoans.filter(l => l.type === \'LENT\' && !l.isSettled).reduce((sum, l) => sum + l.remainingBalance, 0), settings.currency)}',
    '{formatCurrency(summaryTotals.LENT, settings.currency)}'
)
content = content.replace(
    '{formatCurrency(processedLoans.filter(l => l.type === \'BORROWED\' && !l.isSettled).reduce((sum, l) => sum + l.remainingBalance, 0), settings.currency)}',
    '{formatCurrency(summaryTotals.BORROWED, settings.currency)}'
)

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)

print("Totals fixed!")
