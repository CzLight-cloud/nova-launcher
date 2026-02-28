import { useState, useEffect, useCallback } from 'react';

export function useSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await window.electronAPI?.settings.get();
      setSettings(data);
    } catch (e) {
      console.error('Failed to load settings:', e);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = useCallback(async (key, value) => {
    try {
      await window.electronAPI?.settings.set(key, value);
      setSettings(prev => ({ ...prev, [key]: value }));
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }, []);

  return { settings, loading, updateSetting, reload: loadSettings };
}
