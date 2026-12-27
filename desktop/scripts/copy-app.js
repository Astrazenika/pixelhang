// Copies ../app (the web build) into desktop/app so it is packed inside the installer.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'app'), dst = path.join(__dirname, '..', 'app');
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('PixelHang web app copied to desktop/app');
