const fs = require('fs');
let content = fs.readFileSync('src/components/Settings.tsx', 'utf8');

const oldLang = `                  {[
                    { code: 'en', flag: '🇺🇸', name: 'English', desc: 'English (Default)' },
                    { code: 'bn', flag: '🇧🇩', name: 'Bengali', desc: 'বাংলা' },
                    { code: 'es', flag: '🇪🇸', name: 'Spanish', desc: 'Español' },
                    { code: 'hi', flag: '🇮🇳', name: 'Hindi', desc: 'हिन्दी' },
                    { code: 'fr', flag: '🇫🇷', name: 'French', desc: 'Français' },
                    { code: 'de', flag: '🇩🇪', name: 'German', desc: 'Deutsch' },
                    { code: 'ar', flag: '🇸🇦', name: 'Arabic', desc: 'العربية' }
                  ].map(lang => (`;

const newLang = `                  {[
                    { code: 'en', flag: '🇺🇸', name: 'English', desc: 'English (Default)' }
                  ].map(lang => (`;

content = content.replace(oldLang, newLang);

fs.writeFileSync('src/components/Settings.tsx', content);
