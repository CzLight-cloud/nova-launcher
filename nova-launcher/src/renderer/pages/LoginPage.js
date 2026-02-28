import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import './LoginPage.css';

export default function LoginPage() {
  const { login } = useAuth();
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setStatus('loading');
    setError('');
    const result = await login();
    if (!result.success) {
      setError(result.error || 'Authentication failed');
      setStatus('error');
    } else {
      setStatus('success');
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="login-grid" />
        <div className="login-glow" />
      </div>

      <div className="login-content fade-in">
        <div className="login-logo">
          <div className="login-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <polygon points="12,2 22,20 2,20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
              <line x1="12" y1="8" x2="12" y2="14" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="17" r="1.5" fill="currentColor"/>
            </svg>
          </div>
          <h1 className="login-title">NOVA LAUNCHER</h1>
          <p className="login-tagline">Modern Minecraft Launcher</p>
        </div>

        <div className="login-card">
          <h2 className="login-card-title">Sign in to continue</h2>
          <p className="login-card-desc">
            Use your Microsoft account to authenticate with Xbox Live and access Minecraft.
          </p>

          {error && (
            <div className="login-error">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <span>{error}</span>
            </div>
          )}

          <button
            className="btn btn-microsoft"
            onClick={handleLogin}
            disabled={status === 'loading'}
          >
            {status === 'loading' ? (
              <>
                <div className="loading-spinner" style={{ width: 18, height: 18 }} />
                Connecting...
              </>
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 21 21" fill="none">
                  <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
                  <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
                  <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
                  <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
                </svg>
                Sign in with Microsoft
              </>
            )}
          </button>

          <div className="login-divider">
            <span>Requirements</span>
          </div>

          <ul className="login-requirements">
            <li>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Microsoft account with Minecraft: Java Edition
            </li>
            <li>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Java 17+ installed for modern versions
            </li>
            <li>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              Internet connection for authentication
            </li>
          </ul>
        </div>

        <p className="login-footer">
          Nova Launcher is not affiliated with Mojang or Microsoft.
          <br />
          Minecraft® is a trademark of Mojang AB.
        </p>
      </div>
    </div>
  );
}
