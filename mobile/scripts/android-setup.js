/* Run after `npx cap add android` / `cap sync`: adds what PixelHang needs to the Android project
   (safe to run many times):
   · permissions: microphone + camera (voice / video in rooms), notifications (Android 13+), vibration
   · pixelhang:// invite links open the app
   · app version from package.json */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const manifest = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (!fs.existsSync(manifest)) { console.error('android/ not found: run "npx cap add android" first'); process.exit(1); }
let xml = fs.readFileSync(manifest, 'utf8');
const perms = ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS', 'android.permission.CAMERA', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE'];
for (const p of perms) if (!xml.includes(`"${p}"`)) xml = xml.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
if (!xml.includes('android.hardware.camera')) xml = xml.replace('</manifest>', '    <uses-feature android:name="android.hardware.camera" android:required="false" />\n    <uses-feature android:name="android.hardware.microphone" android:required="false" />\n</manifest>');
if (!xml.includes('android:scheme="pixelhang"')) {
  xml = xml.replace(/(<activity[\s\S]*?android:name="\.MainActivity"[\s\S]*?>)/, `$1
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="pixelhang" />
            </intent-filter>`);
}
fs.writeFileSync(manifest, xml);
// version name / code from package.json (0.9.0-beta.1 -> versionName "0.9.0-beta.1", versionCode 9001)
const gradle = path.join(root, 'android', 'app', 'build.gradle');
if (fs.existsSync(gradle)) {
  const v = require(path.join(root, 'package.json')).version;
  const m = v.match(/^(\d+)\.(\d+)\.(\d+)(?:-[a-z]+\.(\d+))?/i) || [];
  const code = (+m[1] || 0) * 10000 + (+m[2] || 0) * 1000 + (+m[3] || 0) * 100 + (+m[4] || 1);
  let g = fs.readFileSync(gradle, 'utf8');
  g = g.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, `versionName "${v}"`);
  fs.writeFileSync(gradle, g);
}
console.log('Android project ready for PixelHang (permissions, pixelhang:// links, version).');
