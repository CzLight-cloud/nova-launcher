import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import './InstallationsPage.css';

const POPULAR_VERSIONS = ['1.20.4', '1.19.4', '1.18.2', '1.17.1', '1.16.5', '1.12.2', '1.8.9', '1.7.10'];

export default function InstallationsPage() {
  const [installations, setInstallations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    version: '1.20.4',
    modLoader: 'vanilla',
    ramMin: 512,
    ramMax: 2048,
    jvmArgs: '',
  });
  const [versions, setVersions] = useState([]);

  useEffect(() => {
    loadInstallations();
    loadVersions();
  }, []);

  const loadInstallations = async () => {
    const result = await window.electronAPI?.installations.getAll();
    setInstallations(result || []);
  };

  const loadVersions = async () => {
    const result = await window.electronAPI?.minecraft.getVersionManifest();
    if (result?.success) setVersions(result.versions || []);
  };

  const handleSave = async () => {
    if (!form.name || !form.version) return;
    const installation = {
      id: editId || uuidv4(),
      ...form,
      createdAt: editId ? undefined : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await window.electronAPI?.installations.save(installation);
    setInstallations(prev => {
      const existing = prev.findIndex(i => i.id === installation.id);
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = installation;
        return next;
      }
      return [...prev, installation];
    });

    setShowForm(false);
    setEditId(null);
    setForm({ name: '', version: '1.20.4', modLoader: 'vanilla', ramMin: 512, ramMax: 2048, jvmArgs: '' });
  };

  const handleEdit = (inst) => {
    setEditId(inst.id);
    setForm({
      name: inst.name,
      version: inst.version,
      modLoader: inst.modLoader || 'vanilla',
      ramMin: inst.ramMin || 512,
      ramMax: inst.ramMax || 2048,
      jvmArgs: inst.jvmArgs || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    await window.electronAPI?.installations.delete(id);
    setInstallations(prev => prev.filter(i => i.id !== id));
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditId(null);
    setForm({ name: '', version: '1.20.4', modLoader: 'vanilla', ramMin: 512, ramMax: 2048, jvmArgs: '' });
  };

  return (
    <div className="installations-page">
      <div className="page-header">
        <div>
          <div className="section-title">Installations</div>
          <div className="section-subtitle">Manage your Minecraft configurations</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Installation
        </button>
      </div>

      {showForm && (
        <div className="installation-form fade-in">
          <div className="form-title">{editId ? 'Edit Installation' : 'New Installation'}</div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                className="input"
                placeholder="My Minecraft Setup"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Version</label>
              <select className="input select" value={form.version} onChange={e => setForm(p => ({ ...p, version: e.target.value }))}>
                {POPULAR_VERSIONS.map(v => <option key={v} value={v}>{v}</option>)}
                {versions.length > 0 && <option disabled>─── All ───</option>}
                {versions.map(v => <option key={v.id} value={v.id}>[{v.type}] {v.id}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Mod Loader</label>
              <select className="input select" value={form.modLoader} onChange={e => setForm(p => ({ ...p, modLoader: e.target.value }))}>
                <option value="vanilla">Vanilla</option>
                <option value="forge">Forge</option>
                <option value="fabric">Fabric</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Min RAM (MB)</label>
              <input
                type="number"
                className="input"
                value={form.ramMin}
                min={256}
                max={4096}
                step={256}
                onChange={e => setForm(p => ({ ...p, ramMin: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max RAM (MB)</label>
              <input
                type="number"
                className="input"
                value={form.ramMax}
                min={512}
                max={16384}
                step={512}
                onChange={e => setForm(p => ({ ...p, ramMax: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group form-group-full">
              <label className="form-label">Extra JVM Arguments</label>
              <input
                className="input"
                placeholder="-XX:+UseG1GC -XX:+UnlockExperimentalVMOptions"
                value={form.jvmArgs}
                onChange={e => setForm(p => ({ ...p, jvmArgs: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={!form.name || !form.version}>
              {editId ? 'Save Changes' : 'Create Installation'}
            </button>
          </div>
        </div>
      )}

      <div className="installations-list">
        {installations.length === 0 && !showForm ? (
          <div className="installations-empty">
            <div className="empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.3">
                <rect x="2" y="3" width="20" height="14" rx="2"/>
                <line x1="8" y1="21" x2="16" y2="21"/>
                <line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
            </div>
            <div className="empty-title">No installations yet</div>
            <div className="empty-desc">Create your first installation to get started</div>
            <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>Create Installation</button>
          </div>
        ) : (
          installations.map(inst => (
            <div key={inst.id} className="installation-card fade-in">
              <div className="inst-header">
                <div className="inst-name">{inst.name}</div>
                <div className="inst-badges">
                  <span className="badge badge-release">{inst.version}</span>
                  <span className={`badge badge-${inst.modLoader || 'vanilla'}`}>{inst.modLoader || 'vanilla'}</span>
                </div>
              </div>
              <div className="inst-details">
                <div className="inst-detail">
                  <span className="detail-label">RAM</span>
                  <span className="detail-value">{inst.ramMin || 512}MB – {inst.ramMax || 2048}MB</span>
                </div>
                {inst.jvmArgs && (
                  <div className="inst-detail">
                    <span className="detail-label">JVM Args</span>
                    <span className="detail-value mono">{inst.jvmArgs}</span>
                  </div>
                )}
                {inst.updatedAt && (
                  <div className="inst-detail">
                    <span className="detail-label">Modified</span>
                    <span className="detail-value">{new Date(inst.updatedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
              <div className="inst-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(inst)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                  Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(inst.id)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  </svg>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
