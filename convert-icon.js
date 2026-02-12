const fs = require('fs');
const pngToIco = require('png-to-ico');

console.log('Converting icon.png to icon.ico...');

pngToIco('icon.png')
  .then(buf => {
    fs.writeFileSync('icon.ico', buf);
    console.log('Successfully created icon.ico');
  })
  .catch(err => {
    console.error('Error converting icon:', err);
    process.exit(1);
  });
