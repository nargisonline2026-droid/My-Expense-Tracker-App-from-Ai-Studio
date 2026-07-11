import re

with open('server.ts', 'r') as f:
    content = f.read()

old_isTransient = """                          (error.message && (
                            error.message.toLowerCase().includes("quota") ||
                            error.message.toLowerCase().includes("rate limit") ||
                            error.message.toLowerCase().includes("high demand") ||
                            error.message.toLowerCase().includes("unavailable") ||
                            error.message.toLowerCase().includes("temporary") ||
                            error.message.toLowerCase().includes("overloaded")
                          ));"""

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

content = content.replace(old_isTransient, new_isTransient)

# Also fix the exception handler directly in case it doesn't match:
with open('server.ts', 'w') as f:
    f.write(content)

