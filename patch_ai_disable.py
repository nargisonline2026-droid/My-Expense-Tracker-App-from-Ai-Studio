import re

with open('src/components/TransactionModal.tsx', 'r') as f:
    content = f.read()

# Disable getAISuggestion auto call
old_useEffect = """  useEffect(() => {
    const timer = setTimeout(() => {
      getAISuggestion(formData.notes);
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData.notes, getAISuggestion]);"""

new_useEffect = """  useEffect(() => {
    // AI categorizer temporarily disabled
    // const timer = setTimeout(() => {
    //   getAISuggestion(formData.notes);
    // }, 1000);
    // return () => clearTimeout(timer);
  }, [formData.notes, getAISuggestion]);"""

content = content.replace(old_useEffect, new_useEffect)

# Disable AI assist button
old_button = """                  <button 
                    type="button"
                    onClick={handleSuggestCategory}
                    disabled={isSuggesting}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 px-2 py-0.5 rounded transition-all disabled:opacity-50"
                  >
                    <Sparkles size={12} />
                    {isSuggesting ? 'Thinking...' : 'AI Assist'}
                  </button>"""

new_button = """                  {/* AI assist button temporarily disabled */}
                  {/* <button 
                    type="button"
                    onClick={handleSuggestCategory}
                    disabled={isSuggesting}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 px-2 py-0.5 rounded transition-all disabled:opacity-50"
                  >
                    <Sparkles size={12} />
                    {isSuggesting ? 'Thinking...' : 'AI Assist'}
                  </button> */}"""

content = content.replace(old_button, new_button)

with open('src/components/TransactionModal.tsx', 'w') as f:
    f.write(content)
