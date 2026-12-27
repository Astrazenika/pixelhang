/* PixelHang desktop (Electron) — the same PixelHang web app in its own window, like Discord.
   Security: no Node in the page (contextIsolation + sandbox), only a tiny preload API (preload.js), navigation
   locked to the app's own files, external links open in the system browser, permissions limited to
   microphone / camera / screen share / notifications. */
'use strict';
const { app, BrowserWindow, Tray, Menu, Notification, shell, ipcMain, nativeImage, session, desktopCapturer, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_ID = 'com.pixelhang.app';
const PROTOCOL = 'pixelhang';
const isMac = process.platform === 'darwin';
let win = null, tray = null, quitting = false, pendingLink = '';
let updater = null;
try { updater = require('electron-updater').autoUpdater; } catch (e) { updater = null; }   // not installed in dev: fine

// ---------- small settings file (window size, tray, autostart) ----------
const SETTINGS_FILE = path.join(app.getPath('userData'), 'pixelhang-settings.json');
const DEFAULTS = { closeToTray: true, autoStart: false, bounds: null, maximized: false };
let settings = { ...DEFAULTS };
try { settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) }; } catch (e) { /* first run */ }
const saveSettings = () => { try { fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2)); } catch (e) { /* read-only disk */ } };

// ---------- one window only; pixelhang:// links go to the running app ----------
if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on('second-instance', (_e, argv) => { const link = argv.find(a => a.startsWith(PROTOCOL + '://')); if (link) deliverLink(link); showWindow(); });
}
if (process.defaultApp && process.argv.length >= 2) app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]);
else app.setAsDefaultProtocolClient(PROTOCOL);
app.on('open-url', (e, url) => { e.preventDefault(); deliverLink(url); });   // macOS
{ const first = process.argv.find(a => a.startsWith(PROTOCOL + '://')); if (first) pendingLink = first; }
function deliverLink(url) {
  if (typeof url !== 'string' || !url.startsWith(PROTOCOL + '://') || url.length > 4000) return;
  if (win && !win.webContents.isLoading()) win.webContents.send('ph:deep-link', url); else pendingLink = url;
}
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

const asset = f => path.join(__dirname, 'build', f);
const appIndex = () => path.join(__dirname, 'app', 'index.html');

function createWindow() {
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const b = settings.bounds && settings.bounds.width ? settings.bounds : { width: Math.min(1280, wa.width), height: Math.min(820, wa.height) };
  win = new BrowserWindow({
    ...b, minWidth: 940, minHeight: 600, show: false, backgroundColor: '#0f1115', title: 'PixelHang',
    icon: asset(process.platform === 'win32' ? 'icon.ico' : 'icon-512.png'),
    titleBarStyle: 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 12, y: 9 } } : { titleBarOverlay: { color: '#0f1115', symbolColor: '#b5bac1', height: 32 } }),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true, backgroundThrottling: false }
  });
  if (settings.maximized) win.maximize();
  win.loadFile(appIndex());
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });
  win.webContents.on('did-finish-load', () => { if (pendingLink) { win.webContents.send('ph:deep-link', pendingLink); pendingLink = ''; } });
  const remember = () => { if (!win || win.isMinimized()) return; settings.maximized = win.isMaximized(); if (!settings.maximized) settings.bounds = win.getBounds(); saveSettings(); };
  win.on('resize', remember); win.on('move', remember);
  win.on('close', e => { if (!quitting && settings.closeToTray && tray) { e.preventDefault(); win.hide(); } });
  win.on('focus', () => win.flashFrame(false));
  // lock navigation to the bundled app; links open in the browser
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); openExternal(url); } });
  win.webContents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
  // zoom like a browser (Ctrl + / - / 0); no DevTools in the installed app
  win.webContents.on('before-input-event', (e, input) => {
    const mod = input.control || input.meta; if (input.type !== 'keyDown' || !mod) return;
    const z = win.webContents.getZoomLevel();
    if (input.key === '=' || input.key === '+') { win.webContents.setZoomLevel(Math.min(3, z + 0.5)); e.preventDefault(); }
    else if (input.key === '-') { win.webContents.setZoomLevel(Math.max(-3, z - 0.5)); e.preventDefault(); }
    else if (input.key === '0') { win.webContents.setZoomLevel(0); e.preventDefault(); }
    else if (app.isPackaged && input.shift && (input.key === 'I' || input.key === 'i')) e.preventDefault();
  });
}
function showWindow() { if (!win) return createWindow(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function openExternal(url) { try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') shell.openExternal(u.href); } catch (e) { /* not a URL */ } }

function createTray() {
  const img = nativeImage.createFromPath(asset(isMac ? 'tray-16.png' : 'tray.png'));
  tray = new Tray(img);
  tray.setToolTip('PixelHang');
  const menu = () => Menu.buildFromTemplate([
    { label: 'Open PixelHang', click: showWindow },
    { type: 'separator' },
    { label: 'Start with computer', type: 'checkbox', checked: !!settings.autoStart, click: i => setSetting('autoStart', i.checked) },
    { label: 'Keep running in tray', type: 'checkbox', checked: !!settings.closeToTray, click: i => setSetting('closeToTray', i.checked) },
    { label: 'Check for updates', click: () => checkUpdates(true) },
    { type: 'separator' },
    { label: 'Quit PixelHang', click: () => { quitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(menu());
  tray.on('click', showWindow);
  tray._rebuild = () => tray.setContextMenu(menu());
}
function setSetting(key, value) {
  if (!['autoStart', 'closeToTray'].includes(key)) return;
  settings[key] = !!value; saveSettings();
  if (key === 'autoStart') app.setLoginItemSettings({ openAtLogin: !!value, args: ['--hidden'] });
  if (tray && tray._rebuild) tray._rebuild();
}

// ---------- permissions: only what voice / video / notifications need ----------
function lockPermissions() {
  const ok = new Set(['media', 'notifications', 'clipboard-sanitized-write', 'fullscreen', 'display-capture']);
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(ok.has(perm)));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => ok.has(perm));
  // screen share: share the main screen (the page asks; nothing is captured without the user pressing Share)
  if (session.defaultSession.setDisplayMediaRequestHandler) {
    session.defaultSession.setDisplayMediaRequestHandler((_req, cb) => {
      desktopCapturer.getSources({ types: ['screen'] }).then(s => cb(s[0] ? { video: s[0] } : {})).catch(() => cb({}));
    }, { useSystemPicker: true });
  }
}

// ---------- page <-> app bridge (see preload.js) ----------
ipcMain.on('ph:info', e => { e.returnValue = { os: process.platform, version: app.getVersion(), pendingLink }; pendingLink = ''; });
ipcMain.on('ph:notify', (_e, o) => {
  if (!o || !Notification.isSupported()) return;
  const n = new Notification({ title: String(o.title || 'PixelHang').slice(0, 90), body: String(o.body || '').slice(0, 160), icon: asset('icon-512.png'), silent: false });
  n.on('click', () => { showWindow(); if (win) win.webContents.send('ph:notification-click', String(o.go || '')); });
  n.show();
  if (win && !win.isFocused()) win.flashFrame(true);
});
let lastBadge = 0;
ipcMain.on('ph:badge', (_e, n) => {
  n = Math.max(0, Math.min(999, Number(n) | 0));
  if (n === lastBadge) return; lastBadge = n;
  try { app.setBadgeCount(n); } catch (e) { /* not supported */ }
  if (process.platform === 'win32' && win) win.setOverlayIcon(n ? nativeImage.createFromPath(asset('badge.png')) : null, n ? `${n} unread` : '');
  if (tray) tray.setToolTip(n ? `PixelHang · ${n} unread` : 'PixelHang');
});
ipcMain.on('ph:open-external', (_e, url) => openExternal(String(url || '')));
ipcMain.handle('ph:get-settings', () => ({ autoStart: !!settings.autoStart, closeToTray: !!settings.closeToTray }));
ipcMain.on('ph:set-setting', (_e, k, v) => setSetting(String(k), !!v));
ipcMain.on('ph:check-updates', () => checkUpdates(true));

// ---------- updates (GitHub Releases, see package.json "publish") ----------
function checkUpdates(manual) {
  if (!updater || !app.isPackaged) { if (manual && win) win.webContents.send('ph:update', 'dev'); return; }
  updater.allowPrerelease = true;   // beta builds update to newer betas
  updater.checkForUpdatesAndNotify().catch(() => { if (win) win.webContents.send('ph:update', 'error'); });
}
if (updater) {
  updater.on('update-available', () => win && win.webContents.send('ph:update', 'downloading'));
  updater.on('update-not-available', () => win && win.webContents.send('ph:update', 'latest'));
  updater.on('update-downloaded', () => win && win.webContents.send('ph:update', 'ready'));
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(isMac ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  lockPermissions();
  createWindow();
  createTray();
  setTimeout(() => checkUpdates(false), 8000);
  app.on('activate', showWindow);
});
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (!isMac && !tray) app.quit(); });
app.on('web-contents-created', (_e, wc) => { wc.on('will-attach-webview', e => e.preventDefault()); });
