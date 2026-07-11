import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace(
'''                </a>
              </div>
            </motion.div>
          )}''',
'''                </a>
              </div>
            </motion.div>
          </div>
          )}'''
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
