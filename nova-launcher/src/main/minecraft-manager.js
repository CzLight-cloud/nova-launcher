const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const https = require('https');
const http = require('http');
const crypto = require('crypto');

const VERSION_MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json';
const RESOURCES_URL = 'https://resources.download.minecraft.net';
const LIBRARIES_URL = 'https://libraries.minecraft.net';

class MinecraftManager {
  constructor(settingsManager, emit) {
    this.settingsManager = settingsManager;
    this.emit = emit;
    this.gameProcess = null;
    this.versionManifest = null;
  }

  getGameDir() {
    return this.settingsManager.getGameDir();
  }

  getVersionsDir() {
    return path.join(this.getGameDir(), 'versions');
  }

  getLibrariesDir() {
    return path.join(this.getGameDir(), 'libraries');
  }

  getAssetsDir() {
    return path.join(this.getGameDir(), 'assets');
  }

  getNativesDir(versionId) {
    return path.join(this.getGameDir(), 'versions', versionId, 'natives');
  }

  async getVersionManifest() {
    try {
      const response = await fetch(VERSION_MANIFEST_URL);
      if (!response.ok) throw new Error('Failed to fetch version manifest');
      const manifest = await response.json();
      this.versionManifest = manifest;

      const settings = this.settingsManager.getAll();
      const versions = manifest.versions.filter(v => {
        if (v.type === 'release') return true;
        if (v.type === 'snapshot' && settings.showSnapshots) return true;
        if ((v.type === 'old_beta' || v.type === 'old_alpha') && settings.showBeta) return true;
        return false;
      });

      return { success: true, versions, latest: manifest.latest };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getInstalledVersions() {
    const versionsDir = this.getVersionsDir();
    if (!fs.existsSync(versionsDir)) return [];

    const installed = [];
    const entries = fs.readdirSync(versionsDir);
    for (const entry of entries) {
      const versionDir = path.join(versionsDir, entry);
      const jsonFile = path.join(versionDir, `${entry}.json`);
      const jarFile = path.join(versionDir, `${entry}.jar`);
      if (fs.existsSync(jsonFile) && fs.existsSync(jarFile)) {
        installed.push(entry);
      }
    }
    return installed;
  }

  async downloadFile(url, dest, progressCallback) {
    return new Promise((resolve, reject) => {
      const dir = path.dirname(dest);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const file = fs.createWriteStream(dest);
      const protocol = url.startsWith('https') ? https : http;

      const request = protocol.get(url, (response) => {
        if (response.statusCode === 301 || response.statusCode === 302) {
          file.close();
          fs.unlinkSync(dest);
          return this.downloadFile(response.headers.location, dest, progressCallback)
            .then(resolve)
            .catch(reject);
        }

        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode} for ${url}`));
          return;
        }

        const totalSize = parseInt(response.headers['content-length'], 10);
        let downloadedSize = 0;

        response.on('data', (chunk) => {
          downloadedSize += chunk.length;
          if (progressCallback && totalSize) {
            progressCallback(downloadedSize / totalSize);
          }
        });

        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      });

      request.on('error', (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });

      file.on('error', (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
    });
  }

  async installVersion(versionId, modLoader = 'vanilla') {
    try {
      this.emit('download:progress', { phase: 'Fetching version info', percent: 0, current: 0, total: 0 });

      // Get version manifest
      if (!this.versionManifest) await this.getVersionManifest();

      const versionEntry = this.versionManifest.versions.find(v => v.id === versionId);
      if (!versionEntry) throw new Error(`Version ${versionId} not found`);

      // Fetch version JSON
      const versionResponse = await fetch(versionEntry.url);
      const versionData = await versionResponse.json();

      // Save version JSON
      const versionDir = path.join(this.getVersionsDir(), versionId);
      if (!fs.existsSync(versionDir)) fs.mkdirSync(versionDir, { recursive: true });
      fs.writeFileSync(path.join(versionDir, `${versionId}.json`), JSON.stringify(versionData, null, 2));

      // Download client JAR
      this.emit('download:progress', { phase: 'Downloading client', percent: 5, current: 0, total: 0 });
      const clientJar = path.join(versionDir, `${versionId}.jar`);
      if (!fs.existsSync(clientJar)) {
        await this.downloadFile(versionData.downloads.client.url, clientJar, (p) => {
          this.emit('download:progress', { phase: 'Downloading client', percent: 5 + p * 20 });
        });
      }

      // Download libraries
      await this.downloadLibraries(versionData.libraries, (p) => {
        this.emit('download:progress', { phase: 'Downloading libraries', percent: 25 + p * 40 });
      });

      // Download assets
      await this.downloadAssets(versionData, (p) => {
        this.emit('download:progress', { phase: 'Downloading assets', percent: 65 + p * 30 });
      });

      this.emit('download:progress', { phase: 'Complete', percent: 100 });
      this.emit('download:complete', { versionId });

      return { success: true };
    } catch (error) {
      this.emit('download:error', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  async downloadLibraries(libraries, progressCallback) {
    const toDownload = libraries.filter(lib => {
      if (lib.rules) {
        return this.checkRules(lib.rules);
      }
      return true;
    });

    for (let i = 0; i < toDownload.length; i++) {
      const lib = toDownload[i];
      if (progressCallback) progressCallback(i / toDownload.length);

      try {
        if (lib.downloads?.artifact) {
          const artifact = lib.downloads.artifact;
          const dest = path.join(this.getLibrariesDir(), artifact.path);
          if (!fs.existsSync(dest)) {
            await this.downloadFile(artifact.url, dest);
          }
        }

        // Download natives
        const nativesKey = lib.natives?.[this.getOS()];
        if (nativesKey && lib.downloads?.classifiers?.[nativesKey]) {
          const native = lib.downloads.classifiers[nativesKey];
          const dest = path.join(this.getLibrariesDir(), native.path);
          if (!fs.existsSync(dest)) {
            await this.downloadFile(native.url, dest);
          }
        }
      } catch (e) {
        console.warn(`Failed to download library ${lib.name}:`, e.message);
      }
    }
  }

  async downloadAssets(versionData, progressCallback) {
    if (!versionData.assetIndex) return;

    const assetIndexUrl = versionData.assetIndex.url;
    const assetIndexId = versionData.assetIndex.id;
    const assetIndexPath = path.join(this.getAssetsDir(), 'indexes', `${assetIndexId}.json`);

    if (!fs.existsSync(assetIndexPath)) {
      const dir = path.dirname(assetIndexPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      await this.downloadFile(assetIndexUrl, assetIndexPath);
    }

    const assetIndex = JSON.parse(fs.readFileSync(assetIndexPath, 'utf8'));
    const objects = Object.entries(assetIndex.objects);

    // Download a subset to avoid too many requests (download essentials only for speed)
    const essential = objects.filter(([name]) =>
      name.startsWith('minecraft/sounds') === false || objects.length < 1000
    );

    for (let i = 0; i < Math.min(essential.length, 500); i++) {
      const [name, obj] = essential[i];
      if (progressCallback) progressCallback(i / Math.min(essential.length, 500));

      const hashPrefix = obj.hash.substring(0, 2);
      const assetPath = path.join(this.getAssetsDir(), 'objects', hashPrefix, obj.hash);

      if (!fs.existsSync(assetPath)) {
        try {
          await this.downloadFile(`${RESOURCES_URL}/${hashPrefix}/${obj.hash}`, assetPath);
        } catch (e) {
          // Skip failed assets
        }
      }
    }
  }

  getOS() {
    switch (os.platform()) {
      case 'win32': return 'windows';
      case 'darwin': return 'osx';
      default: return 'linux';
    }
  }

  checkRules(rules) {
    let allow = false;
    for (const rule of rules) {
      if (rule.os) {
        const osName = this.getOS();
        if (rule.os.name === osName) {
          allow = rule.action === 'allow';
        }
      } else {
        allow = rule.action === 'allow';
      }
    }
    return allow;
  }

  buildClasspath(versionData, versionId) {
    const cp = [];

    for (const lib of versionData.libraries) {
      if (lib.rules && !this.checkRules(lib.rules)) continue;
      if (lib.downloads?.artifact) {
        const libPath = path.join(this.getLibrariesDir(), lib.downloads.artifact.path);
        if (fs.existsSync(libPath)) cp.push(libPath);
      }
    }

    // Add the client jar
    const clientJar = path.join(this.getVersionsDir(), versionId, `${versionId}.jar`);
    if (fs.existsSync(clientJar)) cp.push(clientJar);

    return cp.join(path.delimiter);
  }

  extractNatives(versionData, versionId) {
    const nativesDir = this.getNativesDir(versionId);
    if (!fs.existsSync(nativesDir)) fs.mkdirSync(nativesDir, { recursive: true });

    // In production, you'd extract zip natives here
    // For now, just ensure the dir exists
    return nativesDir;
  }

  async launch(config) {
    const { versionId, profile, ram, jvmArgs, gameDir: customGameDir } = config;
    const gameDir = customGameDir || this.getGameDir();

    try {
      const versionJsonPath = path.join(this.getVersionsDir(), versionId, `${versionId}.json`);
      if (!fs.existsSync(versionJsonPath)) {
        return { success: false, error: 'Version not installed. Please install it first.' };
      }

      const versionData = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
      const classpath = this.buildClasspath(versionData, versionId);
      const nativesDir = this.extractNatives(versionData, versionId);

      const settings = this.settingsManager.getAll();
      const minRam = ram?.min || settings.ram?.min || 512;
      const maxRam = ram?.max || settings.ram?.max || 2048;

      // Build JVM arguments
      const jvmArgsList = [
        `-Xms${minRam}m`,
        `-Xmx${maxRam}m`,
        `-Djava.library.path=${nativesDir}`,
        `-Dminecraft.launcher.brand=nova-launcher`,
        `-Dminecraft.launcher.version=1.0.0`,
      ];

      if (jvmArgs) {
        jvmArgsList.push(...jvmArgs.split(' ').filter(Boolean));
      }

      // Add extra JVM args from version data
      if (versionData.arguments?.jvm) {
        for (const arg of versionData.arguments.jvm) {
          if (typeof arg === 'string') {
            const processed = this.processArgument(arg, { nativesDir, classpath, versionId, gameDir });
            if (processed) jvmArgsList.push(processed);
          }
        }
      } else {
        // Legacy format
        jvmArgsList.push(`-cp`, classpath);
      }

      // Main class
      const mainClass = versionData.mainClass;
      jvmArgsList.push(mainClass);

      // Game arguments
      const gameArgsList = [];
      const token = this.settingsManager.get('tokens')?.minecraftToken || 'demo_token';
      const uuid = profile?.id || '00000000-0000-0000-0000-000000000000';
      const username = profile?.name || 'Player';
      const assetIndex = versionData.assetIndex?.id || versionId;

      const argVars = {
        '${auth_player_name}': username,
        '${version_name}': versionId,
        '${game_directory}': gameDir,
        '${assets_root}': this.getAssetsDir(),
        '${assets_index_name}': assetIndex,
        '${auth_uuid}': uuid,
        '${auth_access_token}': token,
        '${user_type}': 'msa',
        '${version_type}': versionData.type || 'release',
        '${resolution_width}': String(settings.windowWidth || 854),
        '${resolution_height}': String(settings.windowHeight || 480),
        '${classpath}': classpath,
        '${natives_directory}': nativesDir,
        '${launcher_name}': 'nova-launcher',
        '${launcher_version}': '1.0.0',
      };

      if (versionData.arguments?.game) {
        for (const arg of versionData.arguments.game) {
          if (typeof arg === 'string') {
            gameArgsList.push(this.replaceVars(arg, argVars));
          }
        }
      } else if (versionData.minecraftArguments) {
        // Legacy argument format
        const legacyArgs = versionData.minecraftArguments.split(' ');
        for (const arg of legacyArgs) {
          gameArgsList.push(this.replaceVars(arg, argVars));
        }
      }

      // Ensure game directory exists
      if (!fs.existsSync(gameDir)) fs.mkdirSync(gameDir, { recursive: true });

      const javaPath = settings.javaPath || 'java';
      const fullArgs = [...jvmArgsList, ...gameArgsList];

      console.log('Launching Minecraft with:', javaPath, fullArgs.join(' '));

      this.gameProcess = spawn(javaPath, fullArgs, {
        cwd: gameDir,
        detached: false,
      });

      this.emit('game:started', { versionId, pid: this.gameProcess.pid });

      this.gameProcess.stdout.on('data', (data) => {
        this.emit('game:log', { type: 'stdout', message: data.toString() });
      });

      this.gameProcess.stderr.on('data', (data) => {
        this.emit('game:log', { type: 'stderr', message: data.toString() });
      });

      this.gameProcess.on('close', (code) => {
        this.gameProcess = null;
        this.emit('game:stopped', { code, versionId });
      });

      this.gameProcess.on('error', (err) => {
        this.emit('game:error', { error: err.message });
        this.gameProcess = null;
      });

      return { success: true, pid: this.gameProcess.pid };
    } catch (error) {
      console.error('Launch error:', error);
      return { success: false, error: error.message };
    }
  }

  processArgument(arg, vars) {
    if (arg.includes('${classpath}')) return vars.classpath;
    if (arg.includes('${natives_directory}')) return arg.replace('${natives_directory}', vars.nativesDir);
    if (arg.includes('${launcher_name}')) return arg.replace('${launcher_name}', 'nova-launcher');
    if (arg.includes('${launcher_version}')) return arg.replace('${launcher_version}', '1.0.0');
    return arg;
  }

  replaceVars(str, vars) {
    let result = str;
    for (const [key, value] of Object.entries(vars)) {
      result = result.replace(key, value);
    }
    return result;
  }

  async stopGame() {
    if (this.gameProcess) {
      this.gameProcess.kill();
      this.gameProcess = null;
      return { success: true };
    }
    return { success: false, error: 'No game running' };
  }
}

module.exports = { MinecraftManager };
