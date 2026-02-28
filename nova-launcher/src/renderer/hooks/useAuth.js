import { useState, useEffect, createContext, useContext } from 'react';

const AuthContext = createContext(null);

export function useAuth() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const saved = await window.electronAPI?.auth.getProfile();
      setProfile(saved);
    } catch (e) {
      console.error('Failed to load profile:', e);
    } finally {
      setLoading(false);
    }
  };

  const login = async () => {
    try {
      const result = await window.electronAPI?.auth.login();
      if (result?.success) {
        setProfile(result.profile);
        return { success: true };
      }
      return { success: false, error: result?.error || 'Login failed' };
    } catch (e) {
      return { success: false, error: e.message };
    }
  };

  const logout = async () => {
    try {
      await window.electronAPI?.auth.logout();
      setProfile(null);
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  return { profile, loading, login, logout, refresh: loadProfile };
}
