import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace:
# {isAdsEnabled && (
#             <motion.div 
#               key={`${adNetwork}-${adMode}`}

# With:
# {isAdsEnabled && (
#           <div className="px-2.5 sm:px-4 md:px-6 pt-2.5">
#             <motion.div 
#               key={`${adNetwork}-${adMode}`}

content = content.replace(
'''        {isAdsEnabled && (
            <motion.div 
              key={`${adNetwork}-${adMode}`}''',
'''        {isAdsEnabled && (
          <div className="px-2.5 sm:px-4 md:px-6 pt-2">
            <motion.div 
              key={`${adNetwork}-${adMode}`}'''
)

# And close the wrapper div
#                 </button>
#               </div>
#             </motion.div>
#           )}
content = content.replace(
'''                </button>
              </div>
            </motion.div>
          )}''',
'''                </button>
              </div>
            </motion.div>
          </div>
          )}'''
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
