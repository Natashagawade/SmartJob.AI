const r = require('express').Router();
const auth = require('../middleware/auth');
r.post('/login', auth, (req,res) => res.json({ user: { id:req.user._id, email:req.user.email, displayName:req.user.displayName, photoURL:req.user.photoURL, resumeKeywords:req.user.resumeKeywords, preferences:req.user.preferences }}));
r.get('/me', auth, (req,res) => res.json(req.user));
module.exports = r;
