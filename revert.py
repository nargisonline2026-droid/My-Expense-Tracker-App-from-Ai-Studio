import re

with open('server.ts', 'r') as f:
    content = f.read()

new_isTransient = """                          (error.message && (
                            error.message.toLowerCase().includes("quota") ||
                            error.message.toLowerCase().includes("rate limit") ||
                            error.message.toLowerCase().includes("rate exceeded") ||
                            error.message.toLowerCase().includes("too many requests") ||
                            error.message.toLowerCase().includes("429") ||
                            error.message.toLowerCase().includes("high demand") ||
                            error.message.toLowerCase().includes("unavailable") ||
                            error.message.toLowerCase().includes("temporary") ||
                            error.message.toLowerCase().includes("overloaded")
                          ));"""
old_isTransient = """                          (error.message && (
                            error.message.toLowerCase().includes("quota") ||
                            error.message.toLowerCase().includes("rate limit") ||
                            error.message.toLowerCase().includes("high demand") ||
                            error.message.toLowerCase().includes("unavailable") ||
                            error.message.toLowerCase().includes("temporary") ||
                            error.message.toLowerCase().includes("overloaded")
                          ));"""

content = content.replace(new_isTransient, old_isTransient)

with open('server.ts', 'w') as f:
    f.write(content)

with open('src/components/TransactionModal.tsx', 'r') as f:
    content = f.read()

new_error_check = """      const errMsg = error.message?.toLowerCase() || '';
      if (errMsg.includes('quota') || errMsg.includes('429') || errMsg.includes('rate limit') || errMsg.includes('rate exceeded') || errMsg.includes('too many requests')) {
        setAiError('AI rate limit reached. Please wait a moment.');
      } else {
        setAiError(error.message || 'AI assist failed');
      }"""
old_error_check = """      if (error.message?.includes('quota') || error.message?.includes('429')) {
        setAiError('AI usage limit reached');
      } else {
        setAiError(error.message || 'AI assist failed');
      }"""

content = content.replace(new_error_check, old_error_check)

with open('src/components/TransactionModal.tsx', 'w') as f:
    f.write(content)
