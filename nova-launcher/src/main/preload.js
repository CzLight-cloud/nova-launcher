const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },

  // Auth
  auth: {
    login: () => ipcRenderer.invoke('auth:login'),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getProfile: () => ipcRenderer.invoke('auth:getProfile'),
    refresh: () => ipcRenderer.invoke('auth:refresh'),
  },

  // Minecraft
  minecraft: {
    getVersionManifest: () => ipcRenderer.invoke('mc:getVersionManifest'),
    getInstalledVersions: () => ipcRenderer.invoke('mc:getInstalledVersions'),
    installVersion: (versionId, modLoader) => ipcRenderer.invoke('mc:installVersion', versionId, modLoader),
    launch: (config) => ipcRenderer.invoke('mc:launch', config),
    stopGame: () => ipcRenderer.invoke('mc:stopGame'),
  },

  // Settings
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (key, value) => ipcRenderer.invoke('settings:set', key, value),
    getGameDir: () => ipcRenderer.invoke('settings:getGameDir'),
    setGameDir: (dir) => ipcRenderer.invoke('settings:setGameDir', dir),
  },

  // Installations
  installations: {
    getAll: () => ipcRenderer.invoke('installations:getAll'),
    save: (installation) => ipcRenderer.invoke('installations:save', installation),
    delete: (id) => ipcRenderer.invoke('installations:delete', id),
  },

  // Shell
  shell: {
    openExternal: (url) => ipcRenderer.send('shell:openExternal', url),
  },

  // Event listeners
  on: (channel, callback) => {
    const validChannels = [
      'download:progress',
      'download:complete',
      'download:error',
      'game:started',
      'game:stopped',
      'game:log',
      'game:error',
    ];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_, data) => callback(data));
    }
  },
  off: (channel, callback) => {
    ipcRenderer.removeListener(channel, callback);
  },
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
