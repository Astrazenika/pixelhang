/* preload.js — the only bridge between the PixelHang page and the desktop app. Exposes window.PHNative with plain
   values only (no Node, no ipcRenderer object). Read by native.js inside index.html. */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('ph:info') || {};
const on = (ch, fn) => { if (typeof fn === 'function') ipcRenderer.on(ch, (_e, v) => fn(String(v == null ? '' : v))); };
contextBridge.exposeInMainWorld('PHNative', {
  os: String(info.os || ''), version: String(info.version || ''), pendingLink: String(info.pendingLink || ''),
  notify: o => ipcRenderer.send('ph:notify', { title: String(o && o.title || ''), body: String(o && o.body || ''), go: String(o && o.go || '') }),
  setBadge: n => ipcRenderer.send('ph:badge', Number(n) || 0),
  openExternal: url => ipcRenderer.send('ph:open-external', String(url || '')),
  getSettings: () => ipcRenderer.invoke('ph:get-settings'),
  setSetting: (k, v) => ipcRenderer.send('ph:set-setting', String(k), !!v),
  checkUpdates: () => ipcRenderer.send('ph:check-updates'),
  onDeepLink: fn => on('ph:deep-link', fn),
  onNotificationClick: fn => on('ph:notification-click', fn),
  onUpdate: fn => on('ph:update', fn)
});
