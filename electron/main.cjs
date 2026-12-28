const path = require('node:path');
const { app, BrowserWindow, clipboard, ipcMain, session, shell } = require('electron');
const { fetchSimbrief, fetchWeatherAtis } = require('./aviationProxy.cjs');
const {
  initAutoUpdater,
  checkForUpdates,
  quitAndInstallUpdate,
  getUpdaterState,
  consumePendingChangelog,
} = require('./updater.cjs');

const isDev = !app.isPackaged;
let mainWindow = null;

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'github.com',
  'www.simbrief.com',
  'dispatch.simbrief.com',
]);

function isAllowedExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function assertTrustedSender(event) {
  const frameUrl = event?.senderFrame?.url || '';
  if (!frameUrl) throw new Error('Blocked untrusted IPC caller.');
  if (isDev) {
    if (
      frameUrl.startsWith('http://localhost:5174/') ||
      frameUrl.startsWith('http://127.0.0.1:5174/')
    ) {
      return;
    }
    throw new Error('Blocked IPC caller outside dev server.');
  }
  if (!frameUrl.startsWith('file://')) {
    throw new Error('Blocked IPC caller from non-local origin.');
  }
}

function buildCspHeader() {
  if (isDev) {
    return [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://cdn.jsdelivr.net",
      "connect-src 'self' ws://localhost:5174 ws://127.0.0.1:5174 http://localhost:5174 http://127.0.0.1:5174",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ');
  }

  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://cdn.jsdelivr.net",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

function sendUpdaterEvent(state) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ofpx:updaterEvent', state);
  }
}

function configureSessionSecurity() {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);

  const csp = buildCspHeader();
  ses.webRequest.onHeadersReceived((details, callback) => {
    const isAppOrigin =
      details.url.startsWith('file://') ||
      (isDev &&
        (details.url.startsWith('http://localhost:5174') ||
          details.url.startsWith('http://127.0.0.1:5174')));

    if (!isAppOrigin) {
      callback({ responseHeaders: details.responseHeaders });
      return;
    }

    const headers = { ...details.responseHeaders };
    headers['Content-Security-Policy'] = [csp];
    headers['X-Content-Type-Options'] = ['nosniff'];
    callback({ responseHeaders: headers });
  });
}

const ALLOWED_UI_SCALES = new Set(['auto', '0.85', '0.95', '1', '1.1', '1.25', '1.4']);
let currentUiScaleMode = 'auto';
let resizeZoomTimer = null;

function computeAutoZoomFactor(win) {
  if (!win || win.isDestroyed()) return 1;
  const [w, h] = win.getContentSize();
  if (!w || !h) return 1;
  const dimScale = Math.min(w / 1440, h / 860);
  let factor;
  if (dimScale >= 1) {
    factor = 1 + (dimScale - 1) * 0.62;
    factor = Math.min(1.65, Math.max(1.0, factor));
  } else {
    factor = 1 - (1 - dimScale) * 0.45;
    factor = Math.max(0.85, Math.min(1.0, factor));
  }
  return Math.round(factor * 100) / 100;
}

function sendScaleEvent(win, factor) {
  if (win && !win.isDestroyed()) {
    win.webContents.send('ofpx:uiScaleChanged', {
      mode: currentUiScaleMode,
      factor,
    });
  }
}

function applyWindowZoom(win) {
  if (!win || win.isDestroyed()) return 1;
  let factor = 1;
  if (currentUiScaleMode === 'auto') {
    factor = computeAutoZoomFactor(win);
  } else {
    const parsed = Number(currentUiScaleMode);
    factor = Number.isFinite(parsed) ? Math.min(1.65, Math.max(0.8, parsed)) : 1;
  }
  win.webContents.setZoomFactor(factor);
  sendScaleEvent(win, factor);
  return factor;
}

function scheduleWindowZoom(win, delayMs = 50) {
  if (resizeZoomTimer) clearTimeout(resizeZoomTimer);
  resizeZoomTimer = setTimeout(() => {
    resizeZoomTimer = null;
    applyWindowZoom(win);
  }, delayMs);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 920,
    minWidth: 880,
    minHeight: 600,
    title: `OFPX v${app.getVersion()} — Interactive SimBrief OFP Decoder`,
    icon: path.join(__dirname, '../build/icon.png'),
    backgroundColor: '#0c1118',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    const allowedDev =
      isDev &&
      (targetUrl.startsWith('http://localhost:5174') ||
        targetUrl.startsWith('http://127.0.0.1:5174'));
    if (!allowedDev) event.preventDefault();
  });

  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault());

  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5174';
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.setVisualZoomLevelLimits(1, 1);
    applyWindowZoom(mainWindow);
    sendUpdaterEvent(getUpdaterState());
  });

  mainWindow.on('resize', () => {
    if (currentUiScaleMode === 'auto') scheduleWindowZoom(mainWindow, 50);
  });

  for (const evt of ['maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) {
    mainWindow.on(evt, () => {
      if (currentUiScaleMode === 'auto') scheduleWindowZoom(mainWindow, 35);
    });
  }

  mainWindow.on('closed', () => {
    if (resizeZoomTimer) {
      clearTimeout(resizeZoomTimer);
      resizeZoomTimer = null;
    }
    mainWindow = null;
  });
}

ipcMain.handle('ofpx:setUiScale', async (event, mode) => {
  assertTrustedSender(event);
  const safeMode = typeof mode === 'string' && ALLOWED_UI_SCALES.has(mode) ? mode : 'auto';
  currentUiScaleMode = safeMode;
  const factor = applyWindowZoom(mainWindow);
  return { mode: safeMode, factor };
});

ipcMain.handle('ofpx:fetchSimbrief', async (event, params) => {
  assertTrustedSender(event);
  return fetchSimbrief(params || {});
});

ipcMain.handle('ofpx:fetchWeatherAtis', async (event, params) => {
  assertTrustedSender(event);
  const safeParams = params && typeof params === 'object' ? params : {};
  return fetchWeatherAtis({
    icao: safeParams.icao,
    source: safeParams.source || 'realworld',
  });
});

ipcMain.handle('ofpx:getUpdaterState', async (event) => {
  assertTrustedSender(event);
  return getUpdaterState();
});

ipcMain.handle('ofpx:checkForUpdates', async (event) => {
  assertTrustedSender(event);
  return checkForUpdates();
});

ipcMain.handle('ofpx:quitAndInstallUpdate', async (event) => {
  assertTrustedSender(event);
  return quitAndInstallUpdate();
});

ipcMain.handle('ofpx:consumePendingChangelog', async (event) => {
  assertTrustedSender(event);
  return consumePendingChangelog();
});

ipcMain.handle('ofpx:copyToClipboard', async (event, text) => {
  assertTrustedSender(event);
  if (typeof text !== 'string' || text.length === 0 || text.length > 65536) return false;
  clipboard.writeText(text);
  return true;
});

app.whenReady().then(() => {
  configureSessionSecurity();
  createWindow();
  initAutoUpdater(sendUpdaterEvent);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
