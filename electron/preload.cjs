const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ofpX', {
  isElectron: true,
  platform: process.platform,
  fetchSimbrief: (params) => ipcRenderer.invoke('ofpx:fetchSimbrief', params),
  fetchWeatherAtis: (params) => ipcRenderer.invoke('ofpx:fetchWeatherAtis', params),
  getUpdaterState: () => ipcRenderer.invoke('ofpx:getUpdaterState'),
  checkForUpdates: () => ipcRenderer.invoke('ofpx:checkForUpdates'),
  quitAndInstallUpdate: () => ipcRenderer.invoke('ofpx:quitAndInstallUpdate'),
  consumePendingChangelog: () => ipcRenderer.invoke('ofpx:consumePendingChangelog'),
  copyToClipboard: (text) => ipcRenderer.invoke('ofpx:copyToClipboard', text),
  setUiScale: (mode) => ipcRenderer.invoke('ofpx:setUiScale', mode),
  onUiScaleChanged: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('ofpx:uiScaleChanged', handler);
    return () => ipcRenderer.removeListener('ofpx:uiScaleChanged', handler);
  },
  onUpdaterEvent: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('ofpx:updaterEvent', handler);
    return () => ipcRenderer.removeListener('ofpx:updaterEvent', handler);
  },
});
