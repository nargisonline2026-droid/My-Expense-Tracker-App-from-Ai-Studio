import re

with open('src/components/TransactionModal.tsx', 'r') as f:
    content = f.read()

old_error_check = """      if (error.message?.includes('quota') || error.message?.includes('429')) {
        setAiError('AI usage limit reached');
      } else {
        setAiError(error.message || 'AI assist failed');
      }"""

new_error_check = """      const errMsg = error.message?.toLowerCase() || '';
      if (errMsg.includes('quota') || errMsg.includes('429') || errMsg.includes('rate limit') || errMsg.includes('rate exceeded') || errMsg.includes('too many requests')) {
        setAiError('AI rate limit reached. Please wait a moment.');
      } else {
        setAiError(error.message || 'AI assist failed');
      }"""

content = content.replace(old_error_check, new_error_check)

with open('src/components/TransactionModal.tsx', 'w') as f:
    f.write(content)
