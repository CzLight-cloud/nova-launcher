const path = require('path');
const fs = require('fs');
const os = require('os');
const { app } = require('electron');

class SettingsManager {
  constructor() {
    this.configDir = path.join(app.getPath('userData'), 'nova-launcher');
    this.configFile = path.join(this.configDir, 'settings.json');
    this.installationsFile = path.join(this.configDir, 'installations.json');
    this.ensureConfigDir();
    this.settings = this.load();
    this.installations = this.loadInstallations();
  }

  ensureConfigDir() {
    if (!fs.existsSync(this.configDir)) {
      fs.mkdirSync(this.configDir, { recursive: true });
    }
  }

  getDefaults() {
    const gameDir = path.join(os.homedir(), '.nova-launcher');
    return {
      gameDir,
      javaPath: 'java',
      ram: { min: 512, max: 2048 },
      theme: 'dark',
      closeOnLaunch: false,
      showSnapshots: false,
      showBeta: false,
      jvmArgs: '',
      windowWidth: 854,
      windowHeight: 480,
      profile: null,
      lastVersion: null,
    };
  }

  load() {
    try {
      if (fs.existsSync(this.configFile)) {
        const data = JSON.parse(fs.readFileSync(this.configFile, 'utf8'));
        return { ...this.getDefaults(), ...data };
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
    return this.getDefaults();
  }

  loadInstallations() {
    try {
      if (fs.existsSync(this.installationsFile)) {
        return JSON.parse(fs.readFileSync(this.installationsFile, 'utf8'));
      }
    } catch (e) {
      console.error('Failed to load installations:', e);
    }
    return [];
  }

  save() {
    try {
      fs.writeFileSync(this.configFile, JSON.stringify(this.settings, null, 2));
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }

  saveInstallationsFile() {
    try {
      fs.writeFileSync(this.installationsFile, JSON.stringify(this.installations, null, 2));
    } catch (e) {
      console.error('Failed to save installations:', e);
    }
  }

  getAll() {
    return this.settings;
  }

  get(key) {
    return this.settings[key];
  }

  set(key, value) {
    this.settings[key] = value;
    this.save();
    return { success: true };
  }

  getGameDir() {
    return this.settings.gameDir || path.join(os.homedir(), '.nova-launcher');
  }

  getInstallations() {
    return this.installations;
  }

  saveInstallation(installation) {
    const existing = this.installations.findIndex(i => i.id === installation.id);
    if (existing >= 0) {
      this.installations[existing] = installation;
    } else {
      this.installations.push(installation);
    }
    this.saveInstallationsFile();
    return { success: true };
  }

  deleteInstallation(id) {
    this.installations = this.installations.filter(i => i.id !== id);
    this.saveInstallationsFile();
    return { success: true };
  }
}

module.exports = { SettingsManager };
