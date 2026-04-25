const r = require('express').Router();
const auth = require('../middleware/auth');
const TrackerJob = require('../models/TrackerJob');
r.get('/', auth, async(req,res)=>{ res.json(await TrackerJob.find({userId:req.user._id}).sort({appliedAt:-1})); });
r.post('/', auth, async(req,res)=>{ try{const j=await TrackerJob.create({...req.body,userId:req.user._id}); res.status(201).json(j);}catch(e){res.status(500).json({error:e.message});} });
r.patch('/:id/status', auth, async(req,res)=>{ const j=await TrackerJob.findOneAndUpdate({_id:req.params.id,userId:req.user._id},{status:req.body.status},{new:true}); res.json(j); });
r.delete('/:id', auth, async(req,res)=>{ await TrackerJob.findOneAndDelete({_id:req.params.id,userId:req.user._id}); res.json({ok:true}); });
module.exports = r;
