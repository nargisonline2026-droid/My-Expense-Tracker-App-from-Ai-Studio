import re

with open('src/components/LoanManager.tsx', 'r') as f:
    content = f.read()

# 1. Change onEdit to use loan.remainingBalance instead of loan.totalAmount
content = content.replace("setFormAmount(loan.totalAmount.toString());", "setFormAmount((loan.remainingBalance || 0).toString());")

# 2. Change handleAddLoan to add totalRepaid to the formAmount
old_handle_add = """  const handleAddLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = {
      personName: formPersonName,
      totalAmount: parseFloat(formAmount),
      type: loanType,
      dueDate: formDueDate,
      notes: formNotes,
      isSettled: formIsSettled
    };

    if (editingLoanId) {
      updateLoan(editingLoanId, payload);
    } else {
      addLoan({ ...payload, date: new Date().toISOString() });
    }
    
    setActiveTab(loanType);
    setIsAddModalOpen(false);
    setEditingLoanId(null);
  };"""

new_handle_add = """  const handleAddLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const baseAmount = parseFloat(formAmount);

    if (editingLoanId) {
      const repayments = loanRepayments.filter(r => r.loanId === editingLoanId);
      const totalRepaid = repayments.reduce((sum, r) => sum + r.amount, 0);
      const newTotalAmount = baseAmount + totalRepaid;
      
      const payload = {
        personName: formPersonName,
        totalAmount: newTotalAmount,
        type: loanType,
        dueDate: formDueDate,
        notes: formNotes,
        isSettled: formIsSettled
      };
      updateLoan(editingLoanId, payload);
    } else {
      const payload = {
        personName: formPersonName,
        totalAmount: baseAmount,
        type: loanType,
        dueDate: formDueDate,
        notes: formNotes,
        isSettled: formIsSettled
      };
      addLoan({ ...payload, date: new Date().toISOString() });
    }
    
    setActiveTab(loanType);
    setIsAddModalOpen(false);
    setEditingLoanId(null);
  };"""

content = content.replace(old_handle_add, new_handle_add)

with open('src/components/LoanManager.tsx', 'w') as f:
    f.write(content)
