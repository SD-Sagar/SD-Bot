const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

router.post('/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = new User({
      email,
      password: hashedPassword,
    });

    await user.save();

    const payload = { userId: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ token, user: { id: user._id, email: user.email, avatarUrl: user.avatarUrl, themeMode: user.themeMode, accentColor: user.accentColor } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const payload = { userId: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, user: { id: user._id, email: user.email, avatarUrl: user.avatarUrl, themeMode: user.themeMode, accentColor: user.accentColor } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

const multer = require('multer');
const path = require('path');
const authMiddleware = require('../middleware/authMiddleware');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    cb(null, req.userId + '-' + Date.now() + path.extname(file.originalname))
  }
});
const upload = multer({ storage: storage });

router.put('/profile', authMiddleware, upload.single('avatar'), async (req, res) => {
  try {
    const { themeMode, accentColor } = req.body;
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (req.file) {
      user.avatarUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    }
    if (themeMode) user.themeMode = themeMode;
    if (accentColor) user.accentColor = accentColor;

    await user.save();
    res.json({ id: user._id, email: user.email, avatarUrl: user.avatarUrl, themeMode: user.themeMode, accentColor: user.accentColor });
  } catch (err) {
    console.error("Profile update error:", err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
