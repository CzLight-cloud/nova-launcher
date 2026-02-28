import React, { useRef, useEffect, useState } from 'react';
import './LogsWindow.css';

export default function LogsWindow({ logs, onClose, isRunning }) {
  const logsEndRef = useRef(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (autoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const filteredLogs = filter
    ? logs.filter(l => l.message.toLowerCase().includes(filter.toLowerCase()))
    : logs;

  const handleCopy = () => {
    const text = logs.map(l => `[${l.type.toUpperCase()}] ${l.message}`).join('');
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="logs-overlay">
      <div className="logs-window fade-in">
        <div className="logs-header">
          <div className="logs-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
            </svg>
            <span>Game Logs</span>
            {isRunning && <div className="log-running-badge">LIVE</div>}
          </div>
          <div className="logs-actions">
            <input
              className="input log-filter"
              placeholder="Filter logs..."
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
            <label className="toggle">
              <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} />
              <div className="toggle-slider" />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Auto-scroll</span>
            </label>
            <button className="btn btn-secondary btn-sm" onClick={handleCopy}>Copy</button>
            <button className="btn btn-secondary btn-sm btn-icon" onClick={onClose}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>
        <div className="logs-body">
          {filteredLogs.length === 0 ? (
            <div className="logs-empty">
              {logs.length === 0 ? 'No logs yet. Launch the game to see output.' : 'No logs match filter.'}
            </div>
          ) : (
            filteredLogs.map((log, i) => (
              <div key={i} className={`log-line ${log.type}`}>
                <span className="log-prefix">[{log.type?.toUpperCase()}]</span>
                <span className="log-message">{log.message}</span>
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>
        <div className="logs-footer">
          <span>{logs.length} lines</span>
          {isRunning && <span className="log-live">● Receiving output...</span>}
        </div>
      </div>
    </div>
  );
}
