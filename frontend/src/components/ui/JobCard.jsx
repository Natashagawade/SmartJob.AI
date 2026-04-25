import React, { useState } from 'react';
import { MapPin, Building2, ExternalLink, Bookmark, BookmarkCheck, PlusCircle, Clock, AlertCircle } from 'lucide-react';
import { saveJob, unsaveJob, addToTracker } from '../../services/api';
import toast from 'react-hot-toast';

const SRC = {
  adzuna: { label: 'Adzuna', style: { background: 'rgba(59,130,246,.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,.2)' } },
  jsearch: { label: 'JSearch', style: { background: 'rgba(34,197,94,.12)', color: '#4ade80', border: '1px solid rgba(34,197,94,.2)' } },
};

// Client-side URL validation — mirrors the backend logic
function isValidUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const t = url.trim();
  if (!t || t.length < 15) return false;
  if (!/^https?:\/\//i.test(t)) return false;
  try {
    const p = new URL(t);
    const host = p.hostname;
    if (!host || !host.includes('.') || host === 'localhost') return false;
    const tld = host.split('.').pop();
    return tld && tld.length >= 2;
  } catch {
    return false;
  }
}

function ScoreBar({ pct }) {
  const col = pct >= 70 ? '#fff' : pct >= 45 ? '#BFBFBF' : '#3A3A3A';
  return (
    <div>
      <div className="flex justify-between text-[11px] font-bold mb-1" style={{ color: col }}>
        <span>AI Match</span><span>{pct}%</span>
      </div>
      <div className="h-1 rounded-full" style={{ background: '#2A2A2A' }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: col }} />
      </div>
    </div>
  );
}

export default function JobCard({ job, initialSaved = false, onUnsave, showTrackerBtn = true }) {
  const [saved, setSaved] = useState(initialSaved);
  const [saving, setSaving] = useState(false);
  const src = SRC[job.source] || SRC.adzuna;
  const pct = job.matchPct || Math.min(100, Math.round((job.score || 0) / 2.5));
  const hasValidLink = isValidUrl(job.applyUrl);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (saved) {
        await unsaveJob(job.id || job.jobId);
        setSaved(false);
        toast.success('Removed from saved');
        if (onUnsave) onUnsave(job.id || job.jobId);
      } else {
        await saveJob({
          jobId: job.id, title: job.title, company: job.company,
          location: job.location, salaryRaw: job.salaryRaw,
          salaryINR: job.salaryINR, salaryINRFormatted: job.salaryINRFormatted,
          description: job.description?.slice(0, 400),
          applyUrl: job.applyUrl, source: job.source, score: job.score,
        });
        setSaved(true);
        toast.success('Saved!');
      }
    } catch { toast.error('Failed'); }
    setSaving(false);
  };

  const handleTrack = async () => {
    try {
      await addToTracker({
        jobId: job.id || job.jobId, title: job.title, company: job.company,
        location: job.location, salaryINR: job.salaryINR, score: job.score, status: 'applied',
      });
      toast.success('Added to tracker!');
    } catch { toast.error('Already in tracker or failed'); }
  };

  return (
    <div className="card p-5 flex flex-col gap-4 animate-fade-up">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap gap-1.5 mb-2">
            <span className="badge" style={src.style}>{src.label}</span>
            {job.isRemote && (
              <span className="badge" style={{ background: 'rgba(168,85,247,.1)', color: '#c084fc', border: '1px solid rgba(168,85,247,.2)' }}>
                Remote
              </span>
            )}
            {job.employmentType && (
              <span className="badge" style={{ background: '#1E1E1E', color: '#6B6B6B', border: '1px solid #2A2A2A' }}>
                {job.employmentType}
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">{job.title}</h3>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-[#6B6B6B] hover:text-white hover:bg-white/5 transition-all"
          title={saved ? 'Remove from saved' : 'Save job'}
        >
          {saved ? <BookmarkCheck className="w-4 h-4 text-white" /> : <Bookmark className="w-4 h-4" />}
        </button>
      </div>

      {/* Meta */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-sm text-[#BFBFBF]">
          <Building2 className="w-3.5 h-3.5 text-[#6B6B6B] shrink-0" />
          <span className="truncate">{job.company}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-[#6B6B6B]">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{job.location || 'Location not listed'}</span>
        </div>
        <div className="text-sm font-bold" style={{ color: job.salaryINR > 0 ? '#4ade80' : '#3A3A3A' }}>
          {job.salaryINRFormatted || 'Salary Not Disclosed'}
        </div>
        {job.postedAt && (
          <div className="flex items-center gap-1.5 text-xs text-[#6B6B6B]">
            <Clock className="w-3 h-3 shrink-0" />
            {new Date(job.postedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        )}
      </div>

      {job.description && (
        <p className="text-xs text-[#6B6B6B] line-clamp-2 leading-relaxed">{job.description}</p>
      )}

      <ScoreBar pct={pct} />

      {/* Actions */}
      <div className="flex gap-2 mt-auto">
        {hasValidLink ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary flex-1 text-xs py-2"
          >
            <ExternalLink className="w-3.5 h-3.5" />Apply Now
          </a>
        ) : (
          <div
            className="flex-1 flex items-center justify-center gap-2 text-xs py-2 rounded-xl cursor-not-allowed"
            style={{ background: '#1A1A1A', color: '#444', border: '1px solid #2A2A2A' }}
            title="Application link is unavailable"
          >
            <AlertCircle className="w-3.5 h-3.5" />Link Unavailable
          </div>
        )}
        {showTrackerBtn && (
          <button
            onClick={handleTrack}
            className="btn btn-ghost text-xs py-2 px-3 shrink-0"
            title="Add to Tracker"
          >
            <PlusCircle className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
