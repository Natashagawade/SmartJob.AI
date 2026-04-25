const r = require('express').Router();
const auth = require('../middleware/auth');
const JobAlert = require('../models/JobAlert');
r.get('/', auth, async(req,res)=>res.json(await JobAlert.find({userId:req.user._id})));
r.post('/', auth, async(req,res)=>{ const a=await JobAlert.create({...req.body,userId:req.user._id,email:req.user.email}); res.json(a); });
r.delete('/:id', auth, async(req,res)=>{ await JobAlert.findOneAndDelete({_id:req.params.id,userId:req.user._id}); res.json({ok:true}); });
r.patch('/:id/toggle', auth, async(req,res)=>{ const a=await JobAlert.findOne({_id:req.params.id,userId:req.user._id}); if(!a)return res.status(404).json({error:'Not found'}); a.isActive=!a.isActive; await a.save(); res.json(a); });
module.exports = r;
