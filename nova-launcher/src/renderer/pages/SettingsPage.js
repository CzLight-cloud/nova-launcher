import React, { useState, useEffect } from 'react';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../hooks/useAuth';
import './SettingsPage.css';

export default function SettingsPage() {
  const { settings, loading, updateSetting } = useSettings();
  const { profile, logout } = useAuth();

  const [javaPath, setJavaPath] = useState('java');
  const [gameDir, setGameDir] = useState('');
  const [windowWidth, setWindowWidth] = useState(854);
  const [windowHeight, setWindowHeight] = useState(480);
  const [jvmArgs, setJvmArgs] = useState('');
  const [closeOnLaunch, setCloseOnLaunch] = useState(false);
  const [showSnapshots, setShowSnapshots] = useState(false);
  const [showBeta, setShowBeta] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setJavaPath(settings.javaPath || 'java');
      setGameDir(settings.gameDir || '');
      setWindowWidth(settings.windowWidth || 854);
      setWindowHeight(settings.windowHeight || 480);
      setJvmArgs(settings.jvmArgs || '');
      setCloseOnLaunch(settings.closeOnLaunch || false);
      setShowSnapshots(settings.showSnapshots || false);
      setShowBeta(settings.showBeta || false);
    }
  }, [settings]);

  const handleSave = async () => {
    await updateSetting('javaPath', javaPath);
    await updateSetting('gameDir', gameDir);
    await updateSetting('windowWidth', Number(windowWidth));
    await updateSetting('windowHeight', Number(windowHeight));
    await updateSetting('jvmArgs', jvmArgs);
    await updateSetting('closeOnLaunch', closeOnLaunch);
    await updateSetting('showSnapshots', showSnapshots);
    await updateSetting('showBeta', showBeta);

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (loading) {
    return (
      <div className="settings-loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="settings-page">
      <div className="page-header">
        <div>
          <div className="section-title">Settings</div>
          <div className="section-subtitle">Configure your launcher preferences</div>
        </div>
        <button className={`btn ${saved ? 'btn-success' : 'btn-primary'}`} onClick={handleSave}>
          {saved ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Saved!
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
              Save Settings
            </>
          )}
        </button>
      </div>

      <div className="settings-sections">
        {/* Profile */}
        <div className="settings-section">
          <div className="settings-section-title">Account</div>
          <div className="settings-card">
            {profile && (
              <div className="profile-row">
                <div className="profile-avatar-wrap">
                  <img
                    src={`https://mc-heads.net/avatar/${profile.name}/48`}
                    alt={profile.name}
                    className="profile-avatar"
                    onError={(e) => { e.target.src = ''; e.target.style.background = 'var(--bg-tertiary)'; }}
                  />
                </div>
                <div className="profile-info">
                  <div className="profile-name">{profile.name}</div>
                  <div className="profile-uuid">{profile.id}</div>
                </div>
                <button className="btn btn-danger btn-sm" onClick={logout}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Game Directory */}
        <div className="settings-section">
          <div className="settings-section-title">Game Directory</div>
          <div className="settings-card">
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Game Directory</div>
                <div className="setting-desc">Where Minecraft files are stored (worlds, mods, configs)</div>
              </div>
              <input
                className="input setting-input"
                value={gameDir}
                onChange={e => setGameDir(e.target.value)}
                placeholder="~/.nova-launcher"
              />
            </div>
          </div>
        </div>

        {/* Java Settings */}
        <div className="settings-section">
          <div className="settings-section-title">Java Configuration</div>
          <div className="settings-card">
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Java Executable</div>
                <div className="setting-desc">Path to java binary. Use "java" if it's in your PATH</div>
              </div>
              <input
                className="input setting-input mono"
                value={javaPath}
                onChange={e => setJavaPath(e.target.value)}
                placeholder="java"
              />
            </div>
            <div className="setting-divider" />
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Extra JVM Arguments</div>
                <div className="setting-desc">Additional JVM flags applied to every launch</div>
              </div>
              <input
                className="input setting-input mono"
                value={jvmArgs}
                onChange={e => setJvmArgs(e.target.value)}
                placeholder="-XX:+UseG1GC -XX:+UnlockExperimentalVMOptions"
              />
            </div>
          </div>
        </div>

        {/* Window Settings */}
        <div className="settings-section">
          <div className="settings-section-title">Game Window</div>
          <div className="settings-card">
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Default Resolution</div>
                <div className="setting-desc">Starting window size for Minecraft</div>
              </div>
              <div className="resolution-inputs">
                <input
                  type="number"
                  className="input"
                  style={{ width: 90 }}
                  value={windowWidth}
                  onChange={e => setWindowWidth(e.target.value)}
                  placeholder="854"
                />
                <span className="resolution-x">×</span>
                <input
                  type="number"
                  className="input"
                  style={{ width: 90 }}
                  value={windowHeight}
                  onChange={e => setWindowHeight(e.target.value)}
                  placeholder="480"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Launcher Behavior */}
        <div className="settings-section">
          <div className="settings-section-title">Launcher Behavior</div>
          <div className="settings-card">
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Close launcher when game starts</div>
                <div className="setting-desc">Automatically hide the launcher window after launch</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={closeOnLaunch} onChange={e => setCloseOnLaunch(e.target.checked)} />
                <div className="toggle-slider" />
              </label>
            </div>
            <div className="setting-divider" />
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Show snapshot versions</div>
                <div className="setting-desc">Include unstable pre-release versions in the version list</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={showSnapshots} onChange={e => setShowSnapshots(e.target.checked)} />
                <div className="toggle-slider" />
              </label>
            </div>
            <div className="setting-divider" />
            <div className="setting-row">
              <div className="setting-info">
                <div className="setting-name">Show legacy versions</div>
                <div className="setting-desc">Include old Beta and Alpha versions in the version list</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={showBeta} onChange={e => setShowBeta(e.target.checked)} />
                <div className="toggle-slider" />
              </label>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="settings-section">
          <div className="settings-section-title">About</div>
          <div className="settings-card about-card">
            <div className="about-logo">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <polygon points="12,2 22,20 2,20" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round"/>
                <line x1="12" y1="8" x2="12" y2="14" stroke="var(--accent)" strokeWidth="1.5"/>
                <circle cx="12" cy="17" r="1.5" fill="var(--accent)"/>
              </svg>
              <div>
                <div className="about-name">Nova Launcher</div>
                <div className="about-version">Version 1.0.0</div>
              </div>
            </div>
            <div className="about-desc">
              A modern, open-source Minecraft launcher built with Electron and React.
              Not affiliated with Mojang Studios or Microsoft.
            </div>
            <div className="about-links">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => window.electronAPI?.shell.openExternal('https://minecraft.net')}
              >
                Minecraft Website
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => window.electronAPI?.shell.openExternal('https://fabricmc.net')}
              >
                Fabric Docs
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => window.electronAPI?.shell.openExternal('https://minecraftforge.net')}
              >
                Forge Website
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
