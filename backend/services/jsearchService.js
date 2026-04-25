const axios = require('axios');
const { convertJobSalary } = require('./salaryService');
const { isValidApplyUrl } = require('../utils/linkValidator');

module.exports.fetchJSearchJobs = async (role, location = '') => {
  if (!process.env.RAPIDAPI_KEY) return [];
  try {
    const query = location ? `${role} in ${location}` : role;
    const r = await axios.get('https://jsearch.p.rapidapi.com/search', {
      params: { query, page: '1', num_pages: '2', date_posted: 'month' },
      headers: {
        'X-RapidAPI-Key':  process.env.RAPIDAPI_KEY,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
      },
      timeout: 10000,
    });

    return (r.data.data || [])
      .filter(j => isValidApplyUrl(j.job_apply_link))   // ← pre-filter at source
      .map(j => convertJobSalary({
        id:             `jsearch_${j.job_id}`,
        externalId:     j.job_id,
        title:          j.job_title || '',
        company:        j.employer_name || 'Unknown',
        location:       [j.job_city, j.job_state, j.job_country].filter(Boolean).join(', ') || location,
        description:    j.job_description || '',
        salaryRaw:      j.job_min_salary ? `$${j.job_min_salary}` : '',
        salaryMin:      j.job_min_salary || null,
        salaryMax:      j.job_max_salary || null,
        applyUrl:       j.job_apply_link,
        source:         'jsearch',
        postedAt:       j.job_posted_at_datetime_utc || new Date().toISOString(),
        isRemote:       j.job_is_remote || false,
        employmentType: j.job_employment_type || '',
        logo:           j.employer_logo || '',
      }));
  } catch (e) {
    console.error('JSearch error:', e.message);
    return [];
  }
};
