const r = require('express').Router();
const auth = require('../middleware/auth');
const { getOrRefresh } = require('../services/analyticsService');
const SavedJob = require('../models/SavedJob');
const TrackerJob = require('../models/TrackerJob');
const SearchHistory = require('../models/SearchHistory');
const JobAlert = require('../models/JobAlert');

r.get('/', auth, async(req,res)=>{ try {
  const [analytics,saved,applied,history,alerts] = await Promise.all([
    getOrRefresh(req.user._id),
    SavedJob.find({userId:req.user._id}).sort({createdAt:-1}).limit(5),
    TrackerJob.find({userId:req.user._id}).sort({appliedAt:-1}).limit(5),
    SearchHistory.find({userId:req.user._id}).sort({searchedAt:-1}).limit(5),
    JobAlert.find({userId:req.user._id,isActive:true}).limit(3),
  ]);
  res.json({ analytics, saved, applied, history, alerts, user:{ id:req.user._id, displayName:req.user.displayName, email:req.user.email, photoURL:req.user.photoURL, resumeKeywords:req.user.resumeKeywords||[], preferences:req.user.preferences }});
}catch(e){res.status(500).json({error:e.message});}});

r.get('/analytics', auth, async(req,res)=>{ const a=await getOrRefresh(req.user._id); res.json(a); });
module.exports = r;
