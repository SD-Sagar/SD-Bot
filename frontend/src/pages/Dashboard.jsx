import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import axios from 'axios';

const Dashboard = () => {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const fetchChats = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/chats');
      setChats(res.data);
      if (res.data.length > 0 && !activeChat) {
        setActiveChat(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to fetch chats', err);
    }
  };

  useEffect(() => {
    fetchChats();
  }, []);

  const createNewChat = async (title = 'New Chat') => {
    try {
      const res = await axios.post('http://localhost:5000/api/chats', { title });
      setChats([res.data, ...chats]);
      setActiveChat(res.data);
      setIsMobileSidebarOpen(false);
    } catch (err) {
      console.error('Failed to create chat', err);
    }
  };

  const handleChatSelect = (chat) => {
    setActiveChat(chat);
    setIsMobileSidebarOpen(false);
  };

  return (
    <div className="dashboard-container">
      <Sidebar 
        chats={chats} 
        activeChat={activeChat} 
        setActiveChat={handleChatSelect} 
        createNewChat={createNewChat} 
        fetchChats={fetchChats}
        isOpen={isMobileSidebarOpen}
        setIsOpen={setIsMobileSidebarOpen}
      />
      <ChatWindow 
        activeChat={activeChat} 
        fetchChats={fetchChats}
        toggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
      />
    </div>
  );
};

export default Dashboard;
