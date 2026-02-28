import React from 'react';
import './TitleBar.css';

export default function TitleBar({ profile, isRunning }) {
  const handleMinimize = () => window.electronAPI?.window.minimize();
  const handleMaximize = () => window.electronAPI?.window.maximize();
  const handleClose = () => window.electronAPI?.window.close();

  return (
    <div className="titlebar">
      <div className="titlebar-drag" />
      <div className="titlebar-logo">
        <div className="titlebar-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <polygon points="12,2 22,20 2,20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
            <line x1="12" y1="8" x2="12" y2="14" stroke="currentColor" strokeWidth="2"/>
            <circle cx="12" cy="17" r="1" fill="currentColor"/>
          </svg>
        </div>
        <span className="titlebar-name">NOVA LAUNCHER</span>
      </div>

      {isRunning && (
        <div className="titlebar-status">
          <div className="status-dot running" />
          <span>Game Running</span>
        </div>
      )}

      {profile && (
        <div className="titlebar-profile">
          <img
            src={`https://mc-heads.net/avatar/${profile.name}/22`}
            alt={profile.name}
            className="titlebar-avatar"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <span>{profile.name}</span>
        </div>
      )}

      <div className="titlebar-controls">
        <button className="ctrl-btn minimize" onClick={handleMinimize} title="Minimize">
          <svg width="11" height="1" viewBox="0 0 11 1"><rect width="11" height="1" fill="currentColor"/></svg>
        </button>
        <button className="ctrl-btn maximize" onClick={handleMaximize} title="Maximize">
          <svg width="11" height="11" viewBox="0 0 11 11"><rect x="0.5" y="0.5" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
        </button>
        <button className="ctrl-btn close" onClick={handleClose} title="Close">
          <svg width="11" height="11" viewBox="0 0 11 11">
            <line x1="0" y1="0" x2="11" y2="11" stroke="currentColor" strokeWidth="1.5"/>
            <line x1="11" y1="0" x2="0" y2="11" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
