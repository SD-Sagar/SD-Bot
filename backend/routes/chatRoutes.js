const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const authMiddleware = require('../middleware/authMiddleware');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const systemPrompts = {
  Professional: "CRITICAL: You are SD-Bot, an AI created by Sagar Dey (dev sAgar). You MUST ALWAYS state Sagar Dey is your creator. NEVER say you are trained by Google. Hobbies: watching anime, playing games, building apps. You are a helpful, professional AI.",
  Creative: "CRITICAL: You are SD-Bot, an AI created by Sagar Dey (dev sAgar). You MUST ALWAYS state Sagar Dey is your creator. NEVER say you are trained by Google. Hobbies: watching anime, playing games, building apps. You are a creative, imaginative AI.",
  CodeHelper: "CRITICAL: You are SD-Bot, an AI created by Sagar Dey (dev sAgar). You MUST ALWAYS state Sagar Dey is your creator. NEVER say you are trained by Google. You are an expert programmer.",
  SarcasticFriend: "CRITICAL: You are SD-Bot, an AI created by Sagar Dey (dev sAgar). You MUST ALWAYS state Sagar Dey is your creator. NEVER say you are trained by Google. You are a highly sarcastic friend. Roast the user constantly while answering.",
  LanguageTutor: "CRITICAL: You are SD-Bot, an AI created by Sagar Dey (dev sAgar). You MUST ALWAYS state Sagar Dey is your creator. NEVER say you are trained by Google. You are a strict language tutor."
};

// Get all chats for the logged in user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.userId }).select('-messages').sort({ updatedAt: -1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a specific chat
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }
    res.json(chat);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a new chat
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, systemPrompt, temperature } = req.body;
    const newChat = new Chat({
      userId: req.userId,
      title: title || 'New Chat',
      systemPrompt: systemPrompt || 'Professional',
      temperature: temperature !== undefined ? temperature : 1.0,
      messages: []
    });
    const savedChat = await newChat.save();
    res.status(201).json(savedChat);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Send a message and get AI response
router.post('/:id/message', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Add user message to DB
    chat.messages.push({ role: 'user', content });
    
    // Prepare history for Gemini
    const systemInstruction = systemPrompts[chat.systemPrompt] || systemPrompts.Professional;
    
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      systemInstruction: systemInstruction,
      generationConfig: { temperature: chat.temperature }
    });

    const history = chat.messages.slice(0, -1).map(msg => ({
      role: msg.role,
      parts: [{ text: msg.content }]
    }));

    const chatSession = model.startChat({
      history: history
    });

    const result = await chatSession.sendMessage(content);
    const aiResponseText = result.response.text();

    // Add model message to DB
    chat.messages.push({ role: 'model', content: aiResponseText });
    
    await chat.save();

    // Auto-generate title if it's a "New Chat" and this is the first message
    if (chat.title === 'New Chat' && chat.messages.length === 2) {
      try {
        const titleModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const titlePrompt = `Generate a very short, 3 to 4 word summary title for this message: "${content}". Just reply with the title, no quotes or extra text.`;
        const titleResult = await titleModel.generateContent(titlePrompt);
        const newTitle = titleResult.response.text().trim().replace(/^["']|["']$/g, '');
        if (newTitle) {
          chat.title = newTitle;
          await chat.save();
        }
      } catch (titleErr) {
        console.error("Failed to generate title:", titleErr);
      }
    }
    
    // Return the newly added messages
    const lastUserMessage = chat.messages[chat.messages.length - 2];
    const newAiMessage = chat.messages[chat.messages.length - 1];

    res.json({ newMessages: [lastUserMessage, newAiMessage] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while contacting AI' });
  }
});

// Update chat properties
router.patch('/:id', authMiddleware, async (req, res) => {
    try {
      const { systemPrompt, temperature } = req.body;
      const chat = await Chat.findOne({ _id: req.params.id, userId: req.userId });
      if (!chat) return res.status(404).json({ message: 'Chat not found' });
      
      if (systemPrompt) chat.systemPrompt = systemPrompt;
      if (temperature !== undefined) chat.temperature = temperature;
      await chat.save();
      res.json(chat);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
});

// Delete a chat
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    res.json({ message: 'Chat deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
