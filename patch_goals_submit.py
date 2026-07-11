with open('src/components/Goals.tsx', 'r') as f:
    content = f.read()

old_submit = """        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ 
            ...formData, 
            target: Number(formData.target), 
            current: Number(formData.current),
            interestRate: formData.interestRate ? Number(formData.interestRate) : undefined,
            minPayment: formData.minPayment ? Number(formData.minPayment) : undefined
          });
          onClose();
        }} className="space-y-6">"""

new_submit = """        <form onSubmit={(e) => {
          e.preventDefault();
          const goalData: any = { 
            ...formData, 
            target: Number(formData.target), 
            current: Number(formData.current)
          };
          if (formData.interestRate) {
            goalData.interestRate = Number(formData.interestRate);
          } else {
            delete goalData.interestRate;
          }
          if (formData.minPayment) {
            goalData.minPayment = Number(formData.minPayment);
          } else {
            delete goalData.minPayment;
          }
          
          onSave(goalData);
          onClose();
        }} className="space-y-6">"""

content = content.replace(old_submit, new_submit)

with open('src/components/Goals.tsx', 'w') as f:
    f.write(content)
