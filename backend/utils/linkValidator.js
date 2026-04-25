/**
 * linkValidator.js
 *
 * Validates job apply URLs without making HTTP requests.
 * Uses pattern-based rules to filter out clearly dead/invalid links.
 * For a background deep-check (HEAD request), use validateLinkDeep().
 */

const axios = require('axios');

// Domains known to consistently redirect to error pages or 404s
const DEAD_DOMAINS = new Set([
  'jobvite.com/404',
  'greenhouse.io/404',
  'lever.co/404',
]);

// URL patterns that indicate an invalid/placeholder link
const DEAD_PATTERNS = [
  /^https?:\/\/(www\.)?example\.com/i,
  /^https?:\/\/localhost/i,
  /job[_-]?id=\s*$/i,            // ends with empty job ID param
  /\bNULL\b/i,
  /\bUNDEFINED\b/i,
  /^#/,                           // anchor only
  /^javascript:/i,
  /\.pdf$/i,                      // PDFs are not apply links
];

/**
 * Fast, synchronous check — no network requests.
 * Returns true if the URL looks valid enough to show.
 */
function isValidApplyUrl(url) {
  if (!url || typeof url !== 'string') return false;

  const trimmed = url.trim();
  if (!trimmed) return false;

  // Must start with http or https
  if (!/^https?:\/\//i.test(trimmed)) return false;

  // Must be parseable
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  // Must have a real hostname (not IP-only localhost etc.)
  const host = parsed.hostname;
  if (!host || host === 'localhost' || host === '127.0.0.1') return false;

  // Hostname must have at least one dot (e.g. example.com)
  if (!host.includes('.')) return false;

  // TLD must be at least 2 chars
  const tld = host.split('.').pop();
  if (!tld || tld.length < 2) return false;

  // Reject known dead domains
  if (DEAD_DOMAINS.has(host)) return false;

  // Reject known bad patterns in the full URL
  if (DEAD_PATTERNS.some(p => p.test(trimmed))) return false;

  // URL shouldn't be suspiciously short (e.g. "http://x.c")
  if (trimmed.length < 15) return false;

  return true;
}

/**
 * Deep check — makes a HEAD request to confirm the URL is reachable.
 * Used in background validation, NOT in the hot search path.
 *
 * Returns: { url, valid, status, redirectUrl }
 */
async function validateLinkDeep(url, timeoutMs = 5000) {
  if (!isValidApplyUrl(url)) return { url, valid: false, status: 0 };
  try {
    const res = await axios.head(url, {
      timeout: timeoutMs,
      maxRedirects: 5,
      validateStatus: s => s < 500, // accept 2xx, 3xx, 4xx (not 5xx)
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SmartJobBot/1.0)',
      },
    });
    const valid = res.status < 400;
    return { url, valid, status: res.status, redirectUrl: res.request?.res?.responseUrl || url };
  } catch {
    return { url, valid: false, status: 0 };
  }
}

/**
 * Filter a list of job objects to only those with valid apply URLs.
 * Fast — no network IO.
 */
function filterValidJobs(jobs) {
  return jobs.filter(j => isValidApplyUrl(j.applyUrl));
}

module.exports = { isValidApplyUrl, validateLinkDeep, filterValidJobs };
