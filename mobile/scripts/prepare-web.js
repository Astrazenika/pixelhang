// Copies ../app (the web build) into mobile/www, the folder Capacitor packs into the phone app.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'app'), dst = path.join(__dirname, '..', 'www');
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('PixelHang web app copied to mobile/www');
