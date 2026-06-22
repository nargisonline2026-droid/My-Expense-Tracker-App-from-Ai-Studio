import fs from 'fs';
import https from 'https';

const dirs = ['./assets'];
dirs.forEach(d => {
  if (!fs.existsSync(d)) {
    fs.mkdirSync(d);
  }
});

const file = fs.createWriteStream('./assets/icon.png');
https.get('https://placehold.co/1024x1024/1E3A8A/FFFFFF.png?text=Finance', function(response) {
  response.pipe(file);
});
