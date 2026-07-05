const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const re = /      <\/div>\n\s*\{\/\* Main View Reset Data Modal \*\/\}(.|\n)*?onCancel=\{.*?\}\n\s*\/>\n\s*<\/div>\n\s*\);\n\s*\}/m;
const match = content.match(re);
if (match) {
    let text = match[0];
    
    // We want to move `</div>` to the bottom, before `);`
    // Basically, remove the first `      </div>\n` 
    // And wait, the end is `      </div>\n    );\n  }`
    // If the first `</div>` is removed, the ConfirmModal will be inside the wrapper `div`!
    
    let newText = text.replace('      </div>\n', '');
    content = content.replace(text, newText);
    fs.writeFileSync('src/components/Settings.tsx', content);
    console.log("Fixed JSX root element issue.");
} else {
    console.log("Regex didn't match.");
}
