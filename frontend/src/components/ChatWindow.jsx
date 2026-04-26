import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send, Settings2, Loader2, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

const ChatWindow = ({ activeChat, fetchChats, toggleSidebar }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('Professional');
  const [temperature, setTemperature] = useState(1.0);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (activeChat) {
      setSystemPrompt(activeChat.systemPrompt || 'Professional');
      setTemperature(activeChat.temperature !== undefined ? activeChat.temperature : 1.0);
      loadChatHistory();
    } else {
      setMessages([]);
    }
  }, [activeChat]);

  const loadChatHistory = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/chats/${activeChat._id}`);
      setMessages(res.data.messages || []);
      scrollToBottom();
    } catch (err) {
      console.error('Failed to load chat history', err);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }, 50);
  };

  const handleSystemPromptChange = async (e) => {
    const newPrompt = e.target.value;
    setSystemPrompt(newPrompt);
    if (activeChat) {
      try {
        await axios.patch(`http://localhost:5000/api/chats/${activeChat._id}`, { systemPrompt: newPrompt });
        fetchChats(); // Refresh chat list just in case
      } catch (err) {
        console.error('Failed to update prompt', err);
      }
    }
  };

  const handleTemperatureChange = async (e) => {
    const newTemp = parseFloat(e.target.value);
    setTemperature(newTemp);
    if (activeChat) {
      try {
        await axios.patch(`http://localhost:5000/api/chats/${activeChat._id}`, { temperature: newTemp });
      } catch (err) {
        console.error('Failed to update temperature', err);
      }
    }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(e);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeChat || loading) return;

    const userMessage = { role: 'user', content: input, _id: Date.now().toString() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setLoading(true);
    scrollToBottom();

    try {
      const res = await axios.post(`http://localhost:5000/api/chats/${activeChat._id}/message`, {
        content: userMessage.content
      });
      const updatedMessages = await axios.get(`http://localhost:5000/api/chats/${activeChat._id}`);
      setMessages(updatedMessages.data.messages);
      scrollToBottom();
      // If title was "New Chat", fetch chats to update the sidebar title
      if (activeChat.title === 'New Chat') {
        fetchChats();
      }
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setLoading(false);
    }
  };

  if (!activeChat) {
    return (
      <div className="chat-main" style={{ justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
        <button className="hamburger-btn" onClick={toggleSidebar} style={{ position: 'absolute', top: '20px', left: '20px' }}>
          <Menu size={24} />
        </button>
        <p style={{ color: 'var(--text-secondary)', fontSize: '18px' }}>Select a chat or start a new one</p>
      </div>
    );
  }

  return (
    <div className="chat-main">
      <div className="chat-header glass-panel" style={{ borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderRadius: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button className="hamburger-btn" onClick={toggleSidebar}>
            <Menu size={24} />
          </button>
          <h3 style={{ fontSize: '18px', fontWeight: 500 }}>{activeChat.title}</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Creativity: {temperature}</span>
            <input 
              type="range" 
              min="0" 
              max="2" 
              step="0.1" 
              value={temperature} 
              onChange={handleTemperatureChange}
              style={{ width: '80px', accentColor: 'var(--accent-color)' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings2 size={16} color="var(--text-secondary)" />
            <select 
              value={systemPrompt} 
              onChange={handleSystemPromptChange}
              className="glass-input"
              style={{ padding: '6px 12px', fontSize: '14px', borderRadius: '16px' }}
            >
              <option value="Professional" style={{ background: 'var(--bg-color)' }}>Professional</option>
              <option value="Creative" style={{ background: 'var(--bg-color)' }}>Creative</option>
              <option value="CodeHelper" style={{ background: 'var(--bg-color)' }}>Code Helper</option>
              <option value="SarcasticFriend" style={{ background: 'var(--bg-color)' }}>Sarcastic Friend</option>
              <option value="LanguageTutor" style={{ background: 'var(--bg-color)' }}>Language Tutor</option>
            </select>
          </div>
        </div>
      </div>

      <div className="chat-messages">
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div 
              key={msg._id || idx}
              className={`message-wrapper ${msg.role}`}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <div className={`message ${msg.role} glass-panel`}>
                {msg.role === 'model' ? (
                  <ReactMarkdown
                    components={{
                      code({ node, inline, className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        return !inline && match ? (
                          <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            {...props}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        ) : (
                          <code className={className} {...props}>
                            {children}
                          </code>
                        );
                      }
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                ) : (
                  <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
                )}
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div 
              className="message-wrapper model"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="message model glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 className="lucide-spin" size={18} />
                <span>SD-Bot is thinking...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <form onSubmit={sendMessage} className="chat-input-wrapper glass-panel">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder="Type your message... (Shift+Enter for new line)"
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={loading}
            rows={1}
          />
          <button type="submit" className="send-button" disabled={!input.trim() || loading}>
            <Send size={18} />
          </button>
        </form>
      </div>
      
      <style>{`
        .lucide-spin {
          animation: spin 2s linear infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ChatWindow;
