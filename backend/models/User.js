const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  avatarUrl: {
    type: String,
    default: ''
  },
  themeMode: {
    type: String,
    enum: ['dark', 'light'],
    default: 'dark'
  },
  accentColor: {
    type: String,
    default: '#0a84ff'
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
