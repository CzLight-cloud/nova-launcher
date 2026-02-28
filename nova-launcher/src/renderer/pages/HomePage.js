import React, { useState, useEffect, useCallback } from 'react';
import { useSettings } from '../hooks/useSettings';
import { useGameState } from '../hooks/useGameState';
import { useAuth } from '../hooks/useAuth';
import './HomePage.css';

const POPULAR_VERSIONS = ['1.20.4', '1.19.4', '1.16.5', '1.12.2', '1.8.9', '1.7.10'];
const MOD_LOADERS = [
  { id: 'vanilla', label: 'Vanilla', color: '#c0c0c0' },
  { id: 'forge', label: 'Forge', color: '#e76b1c' },
  { id: 'fabric', label: 'Fabric', color: '#b4de8c' },
];

export default function HomePage({ onShowLogs }) {
  const { settings, updateSetting } = useSettings();
  const { isRunning, logs } = useGameState();
  const { profile, logout } = useAuth();

  const [versions, setVersions] = useState([]);
  const [installedVersions, setInstalledVersions] = useState([]);
  const [selectedVersion, setSelectedVersion] = useState('');
  const [selectedLoader, setSelectedLoader] = useState('vanilla');
  const [ramMin, setRamMin] = useState(512);
  const [ramMax, setRamMax] = useState(2048);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ phase: '', percent: 0 });
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadVersions();
    loadInstalledVersions();
  }, []);

  useEffect(() => {
    if (settings) {
      setRamMin(settings.ram?.min || 512);
      setRamMax(settings.ram?.max || 2048);
      setSelectedVersion(settings.lastVersion || '');
    }
  }, [settings]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;

    const handleProgress = (data) => {
      setDownloadProgress(data);
    };

    const handleComplete = (data) => {
      setDownloading(false);
      setDownloadProgress({ phase: '', percent: 0 });
      setInstalledVersions(prev => [...new Set([...prev, data.versionId])]);
      showSuccess(`${data.versionId} installed successfully!`);
    };

    const handleDownloadError = (data) => {
      setDownloading(false);
      setError(data.error);
    };

    api.on('download:progress', handleProgress);
    api.on('download:complete', handleComplete);
    api.on('download:error', handleDownloadError);

    return () => {
      api.removeAllListeners('download:progress');
      api.removeAllListeners('download:complete');
      api.removeAllListeners('download:error');
    };
  }, []);

  const loadVersions = async () => {
    const result = await window.electronAPI?.minecraft.getVersionManifest();
    if (result?.success) {
      setVersions(result.versions || []);
      if (!selectedVersion && result.latest?.release) {
        setSelectedVersion(result.latest.release);
      }
    }
  };

  const loadInstalledVersions = async () => {
    const result = await window.electronAPI?.minecraft.getInstalledVersions();
    if (result) setInstalledVersions(result);
  };

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4000);
  };

  const handleInstall = async () => {
    if (!selectedVersion) return;
    setDownloading(true);
    setError('');
    const result = await window.electronAPI?.minecraft.installVersion(selectedVersion, selectedLoader);
    if (!result?.success && result?.error) {
      setDownloading(false);
      setError(result.error);
    }
  };

  const handleLaunch = async () => {
    if (!selectedVersion || isRunning) return;
    setLaunching(true);
    setError('');

    await updateSetting('lastVersion', selectedVersion);
    await updateSetting('ram', { min: ramMin, max: ramMax });

    const result = await window.electronAPI?.minecraft.launch({
      versionId: selectedVersion,
      profile,
      ram: { min: ramMin, max: ramMax },
    });

    setLaunching(false);

    if (!result?.success) {
      setError(result?.error || 'Failed to launch Minecraft');
    } else {
      onShowLogs?.();
    }
  };

  const handleStop = async () => {
    await window.electronAPI?.minecraft.stopGame();
  };

  const isInstalled = installedVersions.includes(selectedVersion);

  return (
    <div className="home-page">
      <div className="home-bg">
        <div className="home-glow" />
      </div>

      <div className="home-content">
        {/* Hero Section */}
        <div className="hero-section fade-in">
          <div className="hero-text">
            <div className="hero-label">Ready to play</div>
            <h1 className="hero-title">MINECRAFT</h1>
            <p className="hero-subtitle">Configure your game and launch in seconds</p>
          </div>
          <div className="hero-art">
            <div className="hero-cube">
              <div className="cube-face top" />
              <div className="cube-face left" />
              <div className="cube-face right" />
            </div>
          </div>
        </div>

        {/* Main Config Panel */}
        <div className="config-panel fade-in">
          <div className="config-section">
            <div className="config-group">
              <label className="config-label">Version</label>
              <select
                className="input select config-select"
                value={selectedVersion}
                onChange={e => setSelectedVersion(e.target.value)}
                disabled={downloading || isRunning}
              >
                <option value="">Select version...</option>
                {POPULAR_VERSIONS.map(v => (
                  <option key={v} value={v}>
                    {v} {installedVersions.includes(v) ? '✓' : ''}
                  </option>
                ))}
                {versions.length > 0 && <option disabled>─── All Versions ───</option>}
                {versions.map(v => (
                  <option key={v.id} value={v.id}>
                    [{v.type}] {v.id} {installedVersions.includes(v.id) ? '✓' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="config-group">
              <label className="config-label">Mod Loader</label>
              <div className="loader-selector">
                {MOD_LOADERS.map(loader => (
                  <button
                    key={loader.id}
                    className={`loader-btn ${selectedLoader === loader.id ? 'active' : ''}`}
                    onClick={() => setSelectedLoader(loader.id)}
                    disabled={downloading || isRunning}
                    style={{ '--loader-color': loader.color }}
                  >
                    {loader.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="config-section">
            <div className="config-group">
              <label className="config-label">
                RAM Allocation
                <span className="config-label-value">{ramMin}MB – {ramMax}MB</span>
              </label>
              <div className="ram-sliders">
                <div className="ram-slider-row">
                  <span className="ram-label">Min</span>
                  <input
                    type="range"
                    className="slider"
                    min={256}
                    max={4096}
                    step={256}
                    value={ramMin}
                    onChange={e => setRamMin(Number(e.target.value))}
                    disabled={downloading || isRunning}
                  />
                  <span className="ram-value">{ramMin}MB</span>
                </div>
                <div className="ram-slider-row">
                  <span className="ram-label">Max</span>
                  <input
                    type="range"
                    className="slider"
                    min={512}
                    max={16384}
                    step={512}
                    value={ramMax}
                    onChange={e => setRamMax(Number(e.target.value))}
                    disabled={downloading || isRunning}
                  />
                  <span className="ram-value">{ramMax}MB</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status indicators */}
          {selectedVersion && (
            <div className="version-status">
              <div className={`status-pill ${isInstalled ? 'installed' : 'not-installed'}`}>
                <div className="status-pill-dot" />
                {isInstalled ? `${selectedVersion} is installed` : `${selectedVersion} needs to be downloaded`}
              </div>
              <div className="status-pill loader">
                <span>Loader:</span>
                <span className={`badge badge-${selectedLoader}`}>{selectedLoader}</span>
              </div>
            </div>
          )}

          {/* Download progress */}
          {downloading && (
            <div className="download-progress fade-in">
              <div className="progress-header">
                <span>{downloadProgress.phase || 'Preparing...'}</span>
                <span>{Math.round(downloadProgress.percent || 0)}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${downloadProgress.percent || 0}%` }} />
              </div>
            </div>
          )}

          {/* Error / Success */}
          {error && (
            <div className="alert alert-error fade-in">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success fade-in">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              {success}
            </div>
          )}

          {/* Action buttons */}
          <div className="action-buttons">
            {!isInstalled && selectedVersion && !downloading && (
              <button className="btn btn-secondary" onClick={handleInstall} disabled={!selectedVersion}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Download {selectedVersion}
              </button>
            )}

            {isRunning ? (
              <button className="btn btn-launch running" onClick={handleStop}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                  <rect x="6" y="6" width="12" height="12" rx="2"/>
                </svg>
                STOP GAME
              </button>
            ) : (
              <button
                className="btn btn-launch"
                onClick={handleLaunch}
                disabled={!selectedVersion || !isInstalled || launching || downloading}
              >
                {launching ? (
                  <>
                    <div className="loading-spinner" style={{ width: 18, height: 18 }} />
                    Launching...
                  </>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                      <polygon points="5,3 19,12 5,21"/>
                    </svg>
                    LAUNCH
                  </>
                )}
              </button>
            )}

            {logs.length > 0 && (
              <button className="btn btn-secondary btn-icon" onClick={onShowLogs} title="View logs">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Quick Play - Installed versions */}
        {installedVersions.length > 0 && (
          <div className="quick-play fade-in">
            <div className="section-title" style={{ fontSize: 14, marginBottom: 12 }}>Installed Versions</div>
            <div className="quick-play-grid">
              {installedVersions.map(v => (
                <button
                  key={v}
                  className={`quick-card ${selectedVersion === v ? 'selected' : ''}`}
                  onClick={() => setSelectedVersion(v)}
                >
                  <div className="quick-card-version">{v}</div>
                  <div className="quick-card-type">Vanilla</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
