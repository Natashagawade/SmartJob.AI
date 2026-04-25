const r = require('express').Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
r.get('/', auth, async(req,res)=>res.json(req.user.preferences||{}));
r.patch('/', auth, async(req,res)=>{ const u=await User.findByIdAndUpdate(req.user._id,{preferences:{...req.user.preferences,...req.body}},{new:true}); res.json(u.preferences); });
module.exports = r;
