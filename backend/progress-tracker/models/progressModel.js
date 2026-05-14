const mongoose = require('mongoose');

const certificationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, enum: ['SAP', 'AWS', 'DSA', 'GATE', 'Other'], default: 'Other' },
  completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
  targetDate: { type: Date },
  notes: { type: String, default: '' },
}, { _id: false });

const scoreSnapshotSchema = new mongoose.Schema({
  takenAt: { type: Date, default: Date.now },
  githubScore: { type: Number, default: 0 },
  leetcodeScore: { type: Number, default: 0 },
  codechefScore: { type: Number, default: 0 },
  hackerrankScore: { type: Number, default: 0 },
  linkedinScore: { type: Number, default: 0 },
  certificationScore: { type: Number, default: 0 },
  overallReadinessScore: { type: Number, default: 0 },
}, { _id: false });

const progressSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },

  // Platform usernames
  usernames: {
    github: { type: String, default: '' },
    leetcode: { type: String, default: '' },
    codechef: { type: String, default: '' },
    hackerrank: { type: String, default: '' },
  },

  // LinkedIn manual data
  linkedin: {
    headline: { type: String, default: '' },
    skills: [String],
    summary: { type: String, default: '' },
  },

  // Certifications
  certifications: [certificationSchema],

  // Current scores (latest fetch)
  scores: {
    github: {
      repoCount:       { type: Number, default: 0 },
      topLanguages:    [String],
      commitFrequency: { type: Number, default: 0 },
      strengthScore:   { type: Number, default: 0 },
    },
    leetcode: {
      problemsSolved:  { type: Number, default: 0 },
      easySolved:      { type: Number, default: 0 },
      mediumSolved:    { type: Number, default: 0 },
      hardSolved:      { type: Number, default: 0 },
      contestRating:   { type: Number, default: 0 },
      score:           { type: Number, default: 0 },
    },
    codechef: {
      rating:               { type: Number, default: 0 },
      stars:                { type: Number, default: 0 },
      contestsParticipated: { type: Number, default: 0 },
      score:                { type: Number, default: 0 },
    },
    hackerrank: {
      badges:         { type: Number, default: 0 },
      verifiedSkills: [String],
      score:          { type: Number, default: 0 },
    },
    linkedin: {
      missingKeywords:  [String],
      strengthEstimate: { type: String, default: 'Unknown' },
      visibilityScore:  { type: Number, default: 0 },
      score:            { type: Number, default: 0 },
    },
    certification: {
      averageCompletion: { type: Number, default: 0 },
      score:             { type: Number, default: 0 },
    },
  },

  overallReadinessScore: { type: Number, default: 0 },

  // Historical snapshots (weekly)
  history: [scoreSnapshotSchema],

  lastAnalyzedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Progress', progressSchema);
