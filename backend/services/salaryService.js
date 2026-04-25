const RATES = {
  USD: () => parseFloat(process.env.USD_TO_INR) || 83.5,
  EUR: () => parseFloat(process.env.EUR_TO_INR) || 90.2,
  GBP: () => parseFloat(process.env.GBP_TO_INR) || 105.8,
  AED: () => parseFloat(process.env.AED_TO_INR) || 22.7,
  INR: () => 1,
};

const detectCurrency = (text = '') => {
  if (!text) return 'USD';
  if (text.includes('₹') || text.toLowerCase().includes('inr')) return 'INR';
  if (text.includes('£') || text.toLowerCase().includes('gbp')) return 'GBP';
  if (text.includes('€') || text.toLowerCase().includes('eur')) return 'EUR';
  if (text.includes('AED') || text.toLowerCase().includes('aed')) return 'AED';
  return 'USD';
};

const toINR = (amount, currency = 'USD') => {
  const rate = RATES[currency] ? RATES[currency]() : RATES.USD();
  return Math.round(amount * rate);
};

const formatINR = (n) => {
  if (!n || n <= 0) return null;
  return '₹' + n.toLocaleString('en-IN');
};

const convertJobSalary = (job) => {
  const currency = detectCurrency(job.salaryRaw || '');
  let inr = null;

  if (job.salaryMin && job.salaryMin > 0) {
    const min = toINR(job.salaryMin, currency);
    const max = job.salaryMax ? toINR(job.salaryMax, currency) : Math.round(min * 1.3);
    inr = max;
    job.salaryINRFormatted = `${formatINR(min)} – ${formatINR(max)} / yr`;
    job.salaryINR = max;
  } else if (job.salaryRaw) {
    // Try to extract number from string like "$120,000"
    const nums = job.salaryRaw.replace(/,/g, '').match(/\d+(\.\d+)?/g);
    if (nums && nums.length > 0) {
      const avg = nums.reduce((a, b) => a + parseFloat(b), 0) / nums.length;
      inr = toINR(avg, currency);
      job.salaryINRFormatted = formatINR(inr) + ' / yr';
      job.salaryINR = inr;
    }
  }

  if (!job.salaryINRFormatted) job.salaryINRFormatted = 'Salary Not Disclosed';
  return job;
};

module.exports = { convertJobSalary, toINR, formatINR };
