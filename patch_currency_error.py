import re

with open('src/services/currencyService.ts', 'r') as f:
    content = f.read()

# Add handling for rate limits from currency proxy
content = content.replace('throw new Error("Invalid format from API proxy");', 'throw new Error(data["error-type"] || data.error || "Invalid format from API proxy");')

with open('src/services/currencyService.ts', 'w') as f:
    f.write(content)
