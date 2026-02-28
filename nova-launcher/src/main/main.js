const { app, BrowserWindow, ipcMain, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { MinecraftManager } = require('./minecraft-manager');
const { AuthManager } = require('./auth-manager');
const { SettingsManager } = require('./settings-manager');

const isDev = process.env.NODE_ENV === 'development';

let mainWindow;
let minecraftManager;
let authManager;
let settingsManager;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    frame: false,
    transparent: false,
    backgroundColor: '#0a0a0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: path.join(__dirname, '../../assets/icon.png'),
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 16, y: 16 },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../build/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Initialize managers
  settingsManager = new SettingsManager();
  authManager = new AuthManager(settingsManager);
  minecraftManager = new MinecraftManager(settingsManager, (event, data) => {
    if (mainWindow) mainWindow.webContents.send(event, data);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Window controls
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());

// Auth handlers
ipcMain.handle('auth:login', async () => {
  return await authManager.login(mainWindow);
});
ipcMain.handle('auth:logout', async () => {
  return await authManager.logout();
});
ipcMain.handle('auth:getProfile', async () => {
  return await authManager.getProfile();
});
ipcMain.handle('auth:refresh', async () => {
  return await authManager.refreshToken();
});

// Minecraft version handlers
ipcMain.handle('mc:getVersionManifest', async () => {
  return await minecraftManager.getVersionManifest();
});
ipcMain.handle('mc:getInstalledVersions', async () => {
  return await minecraftManager.getInstalledVersions();
});
ipcMain.handle('mc:installVersion', async (_, versionId, modLoader) => {
  return await minecraftManager.installVersion(versionId, modLoader);
});
ipcMain.handle('mc:launch', async (_, config) => {
  return await minecraftManager.launch(config);
});
ipcMain.handle('mc:stopGame', async () => {
  return await minecraftManager.stopGame();
});

// Settings handlers
ipcMain.handle('settings:get', async () => {
  return settingsManager.getAll();
});
ipcMain.handle('settings:set', async (_, key, value) => {
  return settingsManager.set(key, value);
});
ipcMain.handle('settings:getGameDir', async () => {
  return settingsManager.getGameDir();
});
ipcMain.handle('settings:setGameDir', async (_, dir) => {
  return settingsManager.set('gameDir', dir);
});

// Installations
ipcMain.handle('installations:getAll', async () => {
  return settingsManager.getInstallations();
});
ipcMain.handle('installations:save', async (_, installation) => {
  return settingsManager.saveInstallation(installation);
});
ipcMain.handle('installations:delete', async (_, id) => {
  return settingsManager.deleteInstallation(id);
});

// Open external links
ipcMain.on('shell:openExternal', (_, url) => {
  shell.openExternal(url);
});
