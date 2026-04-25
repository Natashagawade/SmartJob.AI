const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  role: { type: String, enum: ['user','assistant'], required: true },
  content: { type: String, required: true },
  structured: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
module.exports = mongoose.model('AssistantHistory', s);
