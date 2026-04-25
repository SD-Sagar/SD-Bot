import React, { useState, useContext, useRef } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { X, Upload, Check } from 'lucide-react';
import { motion } from 'framer-motion';

const SettingsModal = ({ isOpen, onClose }) => {
  const { user, updateUser } = useContext(AuthContext);
  const [themeMode, setThemeMode] = useState(user?.themeMode || 'dark');
  const [accentColor, setAccentColor] = useState(user?.accentColor || '#0a84ff');
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(user?.avatarUrl || null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const colors = [
    { name: 'Apple Blue', value: '#0a84ff' },
    { name: 'Cyberpunk Pink', value: '#ff2a6d' },
    { name: 'Hacker Green', value: '#05d5fa' }, // Wait, hacker green is usually #0f0 but #05d5fa is nice too, let's use actual green
    { name: 'Matrix Green', value: '#00ff41' },
    { name: 'Sunset Orange', value: '#ff7b00' },
    { name: 'Amethyst', value: '#8a2be2' }
  ];

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatar(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    setLoading(true);
    const formData = new FormData();
    if (avatar) formData.append('avatar', avatar);
    formData.append('themeMode', themeMode);
    formData.append('accentColor', accentColor);

    try {
      const res = await axios.put('http://localhost:5000/api/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      updateUser(res.data);
      onClose();
    } catch (err) {
      console.error('Failed to update profile', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <motion.div 
        className="modal-content glass-panel"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
      >
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body">
          <div className="setting-group">
            <h3>Profile Picture</h3>
            <div className="avatar-upload-container">
              <div 
                className="avatar-preview" 
                onClick={() => fileInputRef.current.click()}
                style={{ backgroundImage: preview ? `url(${preview})` : 'none' }}
              >
                {!preview && <Upload size={24} />}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                style={{ display: 'none' }} 
              />
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Click to upload</span>
            </div>
          </div>

          <div className="setting-group">
            <h3>Theme Mode</h3>
            <div className="theme-toggle">
              <button 
                className={`glass-button ${themeMode === 'light' ? 'active-theme' : ''}`}
                onClick={() => setThemeMode('light')}
              >
                Light
              </button>
              <button 
                className={`glass-button ${themeMode === 'dark' ? 'active-theme' : ''}`}
                onClick={() => setThemeMode('dark')}
              >
                Dark
              </button>
            </div>
          </div>

          <div className="setting-group">
            <h3>Accent Color</h3>
            <div className="color-picker">
              {colors.map(c => (
                <div 
                  key={c.value} 
                  className="color-swatch" 
                  style={{ backgroundColor: c.value }}
                  onClick={() => setAccentColor(c.value)}
                  title={c.name}
                >
                  {accentColor === c.value && <Check size={16} color="#fff" style={{ mixBlendMode: 'difference' }} />}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="glass-button" onClick={onClose}>Cancel</button>
          <button className="glass-button primary" onClick={handleSave} disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsModal;
