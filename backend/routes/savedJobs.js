const r = require('express').Router();
const auth = require('../middleware/auth');
const SavedJob = require('../models/SavedJob');
r.get('/', auth, async(req,res)=>{ res.json(await SavedJob.find({userId:req.user._id}).sort({createdAt:-1})); });
r.post('/', auth, async(req,res)=>{ try { const j=await SavedJob.findOneAndUpdate({userId:req.user._id,jobId:req.body.jobId},{...req.body,userId:req.user._id},{upsert:true,new:true}); res.json(j); }catch(e){if(e.code===11000)res.json({msg:'Already saved'});else res.status(500).json({error:'Failed'});} });
r.delete('/:jobId', auth, async(req,res)=>{ await SavedJob.findOneAndDelete({userId:req.user._id,jobId:req.params.jobId}); res.json({ok:true}); });
module.exports = r;
