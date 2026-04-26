import React, { useContext, useState } from 'react';
import { PlusCircle, MessageSquare, LogOut, Trash2, Settings, X } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import SettingsModal from './SettingsModal';

const Sidebar = ({ chats, activeChat, setActiveChat, createNewChat, fetchChats, isOpen, setIsOpen }) => {
  const { user, logout } = useContext(AuthContext);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const deleteChat = async (e, chatId) => {
    e.stopPropagation();
    try {
      await axios.delete(`http://localhost:5000/api/chats/${chatId}`);
      if (activeChat?._id === chatId) {
        setActiveChat(null);
      }
      fetchChats();
    } catch (err) {
      console.error('Failed to delete chat', err);
    }
  };

  return (
    <>
      {isOpen && <div className="mobile-overlay" onClick={() => setIsOpen(false)} />}
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div className="bot-logo" style={{ width: '32px', height: '32px', fontSize: '16px' }}>SD</div>
          <span className="animated-title" style={{ fontSize: '22px' }}>SD-Bot</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="glass-button" 
            onClick={() => createNewChat('New Chat')}
            style={{ padding: '6px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="New Chat"
          >
            <PlusCircle size={20} />
          </button>
          {isOpen && (
            <button 
              className="icon-btn" 
              onClick={() => setIsOpen(false)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>
      
      <div className="chat-list">
        {chats.map((chat) => (
          <motion.div 
            key={chat._id}
            className={`chat-item ${activeChat?._id === chat._id ? 'active' : ''}`}
            onClick={() => setActiveChat(chat)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, overflow: 'hidden' }}>
              <MessageSquare size={18} style={{ flexShrink: 0 }} />
              <span className="chat-item-text">
                {chat.title}
              </span>
            </div>
            <button 
              className="delete-btn" 
              onClick={(e) => deleteChat(e, chat._id)}
              title="Delete Chat"
            >
              <Trash2 size={16} />
            </button>
          </motion.div>
        ))}
      </div>

      <div style={{ padding: '20px', borderTop: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div 
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => setIsSettingsOpen(true)}
          title="Settings"
        >
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="Avatar" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--glass-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Settings size={16} />
            </div>
          )}
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{user?.email.split('@')[0]}</span>
        </div>
        <button className="glass-button" onClick={logout} style={{ padding: '6px', display: 'flex' }} title="Logout">
          <LogOut size={16} />
        </button>
      </div>

      <AnimatePresence>
        {isSettingsOpen && <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />}
      </AnimatePresence>
      </div>
    </>
  );
};

export default Sidebar;
