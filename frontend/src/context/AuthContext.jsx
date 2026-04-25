import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = (themeMode, accentColor) => {
    const root = document.documentElement;
    if (themeMode === 'light') {
      root.style.setProperty('--bg-color', '#f5f5f7');
      root.style.setProperty('--text-primary', '#1d1d1f');
      root.style.setProperty('--text-secondary', '#86868b');
      root.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.7)');
      root.style.setProperty('--glass-border', 'rgba(0, 0, 0, 0.1)');
      root.style.setProperty('--model-msg-bg', 'rgba(0, 0, 0, 0.05)');
    } else {
      root.style.setProperty('--bg-color', '#0a0a0a');
      root.style.setProperty('--text-primary', '#f5f5f7');
      root.style.setProperty('--text-secondary', '#86868b');
      root.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.05)');
      root.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.1)');
      root.style.setProperty('--model-msg-bg', 'rgba(255, 255, 255, 0.08)');
    }
    if (accentColor) {
      root.style.setProperty('--accent-color', accentColor);
      root.style.setProperty('--user-msg-bg', accentColor);
    }
  };

  useEffect(() => {
    const checkLoggedIn = async () => {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      if (token && savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        applyTheme(parsedUser.themeMode, parsedUser.accentColor);
      }
      setLoading(false);
    };
    checkLoggedIn();
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
    applyTheme(userData.themeMode, userData.accentColor);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    applyTheme('dark', '#0a84ff'); // Reset to default on logout
  };

  const updateUser = (newUserData) => {
    const updatedUser = { ...user, ...newUserData };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    applyTheme(updatedUser.themeMode, updatedUser.accentColor);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
