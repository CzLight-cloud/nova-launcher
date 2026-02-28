import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TitleBar from './components/TitleBar';
import HomePage from './pages/HomePage';
import InstallationsPage from './pages/InstallationsPage';
import SettingsPage from './pages/SettingsPage';
import LogsWindow from './components/LogsWindow';
import LoginPage from './pages/LoginPage';
import { useAuth } from './hooks/useAuth';
import { useGameState } from './hooks/useGameState';
import './styles/globals.css';

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [showLogs, setShowLogs] = useState(false);
  const { profile, loading: authLoading } = useAuth();
  const { logs, isRunning } = useGameState();

  if (authLoading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner" />
        <span>Initializing...</span>
      </div>
    );
  }

  if (!profile) {
    return <LoginPage />;
  }

  return (
    <div className="app">
      <TitleBar profile={profile} isRunning={isRunning} />
      <div className="app-body">
        <Sidebar activePage={activePage} onNavigate={setActivePage} isRunning={isRunning} />
        <main className="main-content">
          {activePage === 'home' && <HomePage onShowLogs={() => setShowLogs(true)} />}
          {activePage === 'installations' && <InstallationsPage />}
          {activePage === 'settings' && <SettingsPage />}
        </main>
      </div>
      {showLogs && (
        <LogsWindow logs={logs} onClose={() => setShowLogs(false)} isRunning={isRunning} />
      )}
    </div>
  );
}
