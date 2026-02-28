import { useState, useEffect, useCallback } from 'react';

export function useGameState() {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [currentVersion, setCurrentVersion] = useState(null);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;

    const handleStarted = (data) => {
      setIsRunning(true);
      setCurrentVersion(data.versionId);
      setLogs([{ type: 'info', message: `Game started (PID: ${data.pid})\n` }]);
    };

    const handleStopped = (data) => {
      setIsRunning(false);
      setLogs(prev => [...prev, { type: 'info', message: `\nGame exited with code ${data.code}\n` }]);
    };

    const handleLog = (data) => {
      setLogs(prev => {
        const newLogs = [...prev, data];
        // Keep last 5000 lines
        if (newLogs.length > 5000) return newLogs.slice(-5000);
        return newLogs;
      });
    };

    const handleError = (data) => {
      setLogs(prev => [...prev, { type: 'stderr', message: `ERROR: ${data.error}\n` }]);
      setIsRunning(false);
    };

    api.on('game:started', handleStarted);
    api.on('game:stopped', handleStopped);
    api.on('game:log', handleLog);
    api.on('game:error', handleError);

    return () => {
      api.removeAllListeners('game:started');
      api.removeAllListeners('game:stopped');
      api.removeAllListeners('game:log');
      api.removeAllListeners('game:error');
    };
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  return { isRunning, logs, clearLogs, currentVersion };
}
