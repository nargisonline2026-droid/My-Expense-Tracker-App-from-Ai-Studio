with open('src/main.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "import { AppProvider } from './contexts/AppContext';",
    "import { AppProvider } from './contexts/AppContext';\nimport { ErrorBoundary } from './ErrorBoundary';"
)

content = content.replace(
    "<StrictMode>",
    "<StrictMode>\n    <ErrorBoundary>"
)

content = content.replace(
    "</StrictMode>",
    "    </ErrorBoundary>\n  </StrictMode>"
)

with open('src/main.tsx', 'w') as f:
    f.write(content)
