import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

content = content.replace("              Record Repayment\n            </button>", "              Repayment\n            </button>")
content = content.replace("            Record Repayment\n          </button>", "            Repayment\n          </button>")

# Now for the auto-update amount:
content = content.replace("onRepay={() => setRepaymentTarget(loan.id)}", "onRepay={() => { setRepaymentTarget(loan.id); setRepaymentAmount((loan.remainingBalance || 0).toString()); }}")
content = content.replace("onRepay={() => { setRepaymentTarget(loan.id); setRepaymentAmount((loan.remainingBalance || 0).toString()); }}", "onRepay={() => { setRepaymentTarget(loan.id); setRepaymentAmount(loan.remainingBalance ? loan.remainingBalance.toString() : ''); }}")


# And for the border colors:
# Compact
content = content.replace("border-emerald-300 dark:border-emerald-700/50", "border-emerald-500 dark:border-emerald-500")
content = content.replace("border-rose-300 dark:border-rose-700/50", "border-rose-500 dark:border-rose-500")

# Standard
content = content.replace("border-emerald-400 dark:border-emerald-600/50", "border-emerald-500 dark:border-emerald-500")
content = content.replace("border-rose-400 dark:border-rose-600/50", "border-rose-500 dark:border-rose-500")

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)
