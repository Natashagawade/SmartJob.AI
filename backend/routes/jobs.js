const r = require('express').Router();
const auth = require('../middleware/auth');
const { fetchAdzunaJobs } = require('../services/adzunaService');
const { fetchJSearchJobs } = require('../services/jsearchService');
const { rankJobs } = require('../services/rankingService');
const SearchHistory = require('../models/SearchHistory');
const { filterValidJobs } = require('../utils/linkValidator');

r.get('/', auth, async (req, res) => {
  try {
    const {
      role, location = '', sort = 'score', source = 'all',
      remoteOnly, salaryOnly, salaryMin, employmentType, experience, postedDays,
    } = req.query;

    if (!role?.trim()) return res.status(400).json({ error: 'role is required' });

    const [a, j] = await Promise.allSettled([
      source !== 'jsearch' ? fetchAdzunaJobs(role.trim(), location.trim()) : Promise.resolve([]),
      source !== 'adzuna' ? fetchJSearchJobs(role.trim(), location.trim()) : Promise.resolve([]),
    ]);

    const rawAdzuna = a.value || [];
    const rawJsearch = j.value || [];

    // ── Filter to only jobs with valid apply links ──────────────────
    const validAdzuna  = filterValidJobs(rawAdzuna);
    const validJsearch = filterValidJobs(rawJsearch);

    console.log(
      `[Jobs] ${role} | Adzuna: ${rawAdzuna.length}→${validAdzuna.length} valid` +
      ` | JSearch: ${rawJsearch.length}→${validJsearch.length} valid`
    );

    let jobs = [...validAdzuna, ...validJsearch];

    // ── User-selected filters ────────────────────────────────────────
    if (remoteOnly === 'true')
      jobs = jobs.filter(j => j.isRemote || (j.location || '').toLowerCase().includes('remote'));

    if (salaryOnly === 'true')
      jobs = jobs.filter(j => j.salaryINR > 0);

    if (salaryMin) {
      const m = parseInt(salaryMin);
      if (!isNaN(m)) jobs = jobs.filter(j => !j.salaryINR || j.salaryINR >= m);
    }

    if (employmentType)
      jobs = jobs.filter(j => (j.employmentType || '').toUpperCase().includes(employmentType));

    if (postedDays) {
      const cutoff = Date.now() - parseInt(postedDays) * 86400000;
      jobs = jobs.filter(j => !j.postedAt || new Date(j.postedAt).getTime() >= cutoff);
    }

    // ── Rank ─────────────────────────────────────────────────────────
    let ranked = rankJobs(jobs, role.trim(), location.trim(), req.user.resumeKeywords || [], experience || '');
    if (sort === 'date')   ranked.sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0));
    else if (sort === 'salary') ranked.sort((a, b) => (b.salaryINR || 0) - (a.salaryINR || 0));

    // ── Persist search history ────────────────────────────────────────
    setImmediate(async () => {
      try {
        await SearchHistory.create({
          userId: req.user._id,
          role: role.trim(),
          location: location.trim(),
          resultsCount: ranked.length,
        });
        const count = await SearchHistory.countDocuments({ userId: req.user._id });
        if (count > 50) {
          const oldest = await SearchHistory.findOne({ userId: req.user._id }).sort({ searchedAt: 1 });
          if (oldest) await oldest.deleteOne();
        }
      } catch {}
    });

    res.json({
      jobs: ranked,
      total: ranked.length,
      sources: {
        adzuna:        validAdzuna.length,
        jsearch:       validJsearch.length,
        adzunaFiltered: rawAdzuna.length  - validAdzuna.length,
        jsearchFiltered:rawJsearch.length - validJsearch.length,
      },
    });
  } catch (e) {
    console.error('Job search error:', e);
    res.status(500).json({ error: 'Search failed' });
  }
});

module.exports = r;
