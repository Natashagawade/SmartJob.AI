const r = require('express').Router();
const auth = require('../middleware/auth');
const multer = require('multer');
const { parseResume } = require('../services/resumeService');
const User = require('../models/User');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, f, cb) => f.mimetype === 'application/pdf' ? cb(null, true) : cb(new Error('PDF only')),
});

// Upload & analyze resume
r.post('/upload', auth, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const { text, keywords, analysis, pageCount, wordCount } = await parseResume(req.file.buffer);
    await User.findByIdAndUpdate(req.user._id, {
      resumeText: text,
      resumeKeywords: keywords,
      resumeAnalysis: analysis,
      resumeUploadedAt: new Date(),
    });
    res.json({
      keywords,
      count: keywords.length,
      analysis,
      pageCount,
      wordCount,
      message: analysis ? 'AI-powered analysis complete' : 'Basic analysis complete',
    });
  } catch (e) {
    console.error('Resume upload error:', e);
    res.status(500).json({ error: e.message });
  }
});

// Get current keywords
r.get('/keywords', auth, async (req, res) => {
  const u = await User.findById(req.user._id).select('resumeKeywords');
  res.json({ keywords: u?.resumeKeywords || [] });
});

// Get full resume analysis
r.get('/analysis', auth, async (req, res) => {
  try {
    const u = await User.findById(req.user._id).select('resumeKeywords resumeAnalysis resumeUploadedAt resumeText');
    res.json({
      keywords: u?.resumeKeywords || [],
      analysis: u?.resumeAnalysis || null,
      uploadedAt: u?.resumeUploadedAt || null,
      hasResume: (u?.resumeText || '').length > 10,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = r;
