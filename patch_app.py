import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# We want to move the isAdsEnabled block from inside #view-container to outside, just before it.
# Find the start of #view-container
view_start = content.find('<div id="view-container"')
ad_block_start = content.find('{isAdsEnabled && (', view_start)
ad_block_end = content.find('            </motion.div>\n          )}', ad_block_start) + len('            </motion.div>\n          )}')

ad_block = content[ad_block_start:ad_block_end]

# Remove the ad block from inside view-container
new_content = content[:ad_block_start] + content[ad_block_end:]

# Insert it before view-container
new_content = new_content[:view_start] + ad_block + '\n        ' + new_content[view_start:]

with open('src/App.tsx', 'w') as f:
    f.write(new_content)
