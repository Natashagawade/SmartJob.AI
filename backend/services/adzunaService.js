const axios = require('axios');
const { convertJobSalary } = require('./salaryService');
const { isValidApplyUrl } = require('../utils/linkValidator');

module.exports.fetchAdzunaJobs = async (role, location = '', page = 1) => {
  if (!process.env.ADZUNA_APP_ID) return [];
  try {
    const r = await axios.get(`https://api.adzuna.com/v1/api/jobs/us/search/${page}`, {
      params: {
        app_id: process.env.ADZUNA_APP_ID,
        app_key: process.env.ADZUNA_API_KEY,
        what: role,
        where: location,
        results_per_page: 30,   // fetch more so we still have enough after filtering
      },
      timeout: 10000,
    });

    return (r.data.results || [])
      .filter(j => isValidApplyUrl(j.redirect_url))   // ← pre-filter at source
      .map(j => convertJobSalary({
        id:             `adzuna_${j.id}`,
        externalId:     j.id,
        title:          j.title || '',
        company:        j.company?.display_name || 'Unknown',
        location:       j.location?.display_name || location,
        description:    j.description || '',
        salaryRaw:      j.salary_min ? `$${j.salary_min}` : '',
        salaryMin:      j.salary_min || null,
        salaryMax:      j.salary_max || null,
        applyUrl:       j.redirect_url,
        source:         'adzuna',
        postedAt:       j.created || new Date().toISOString(),
        isRemote:       (j.title + j.description).toLowerCase().includes('remote'),
        employmentType: j.contract_type || '',
      }));
  } catch (e) {
    console.error('Adzuna error:', e.message);
    return [];
  }
};
