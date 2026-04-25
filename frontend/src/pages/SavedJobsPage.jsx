import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getSaved, unsaveJob } from '../services/api';
import {
  Bookmark, MapPin, Building2, ExternalLink, Trash2,
  Search, DollarSign, Clock, RefreshCw, Wifi, Filter,
  ChevronDown, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { GridSkeleton } from '../components/ui/Skeleton';

const SORT_OPTIONS = [
  { value: 'newest',  label: 'Newest First' },
  { value: 'oldest',  label: 'Oldest First' },
  { value: 'score',   label: 'AI Match Score' },
  { value: 'salary',  label: 'Highest Salary' },
];

function SavedCard({ job, onRemove }) {
  const [removing, setRemoving] = useState(false);
  const pct = Math.min(100, Math.round((job.score || 0) / 2.5));
  const barColor = pct >= 70 ? '#4ade80' : pct >= 45 ? '#fbbf24' : '#555';

  const handleRemove = async () => {
    setRemoving(true);
    try {
      await unsaveJob(job.jobId);
      onRemove(job.jobId);
      toast.success('Removed from saved');
    } catch {
      toast.error('Failed to remove');
      setRemoving(false);
    }
  };

  return (
    <div className="card p-5 flex flex-col gap-3 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap gap-1.5 mb-2">
            <span className="badge" style={
              job.source === 'jsearch'
                ? { background: 'rgba(34,197,94,.12)', color: '#4ade80', border: '1px solid rgba(34,197,94,.2)' }
                : { background: 'rgba(59,130,246,.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,.2)' }
            }>{job.source === 'jsearch' ? 'JSearch' : 'Adzuna'}</span>
            {job.isRemote && (
              <span className="badge" style={{ background: 'rgba(168,85,247,.1)', color: '#c084fc', border: '1px solid rgba(168,85,247,.2)' }}>
                <Wifi className="w-2.5 h-2.5" />Remote
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">{job.title}</h3>
        </div>
        <button onClick={handleRemove} disabled={removing}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-[#444] hover:text-[#f87171] hover:bg-red-500/10 transition-all shrink-0">
          {removing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-sm text-[#BFBFBF]">
          <Building2 className="w-3.5 h-3.5 text-[#6B6B6B] shrink-0" />
          <span className="truncate">{job.company}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-[#6B6B6B]">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{job.location || 'Location not listed'}</span>
        </div>
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: job.salaryINR > 0 ? '#4ade80' : '#3A3A3A' }}>
          <DollarSign className="w-3.5 h-3.5 shrink-0" />
          {job.salaryINRFormatted || 'Salary not disclosed'}
        </div>
        {job.createdAt && (
          <div className="flex items-center gap-1.5 text-xs text-[#444]">
            <Clock className="w-3 h-3 shrink-0" />
            Saved {new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
        )}
      </div>

      {/* AI score bar */}
      {job.score > 0 && (
        <div>
          <div className="flex justify-between text-[11px] font-bold mb-1" style={{ color: barColor }}>
            <span>AI Match</span><span>{pct}%</span>
          </div>
          <div className="h-1 rounded-full" style={{ background: '#2A2A2A' }}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: barColor }} />
          </div>
        </div>
      )}

      <a href={job.applyUrl} target="_blank" rel="noopener noreferrer"
        className="btn btn-primary w-full text-xs py-2.5 mt-auto">
        <ExternalLink className="w-3.5 h-3.5" />Apply Now
      </a>
    </div>
  );
}

export default function SavedJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('newest');
  const [filter, setFilter] = useState('');
  const [showSort, setShowSort] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getSaved();
      setJobs(r.data || []);
    } catch {
      toast.error('Failed to load saved jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleRemove = (jobId) => setJobs(prev => prev.filter(j => j.jobId !== jobId));

  const sorted = [...jobs]
    .filter(j => !filter || j.title?.toLowerCase().includes(filter.toLowerCase()) || j.company?.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === 'score')  return (b.score || 0) - (a.score || 0);
      if (sort === 'salary') return (b.salaryINR || 0) - (a.salaryINR || 0);
      return 0;
    });

  const remoteCount = jobs.filter(j => j.isRemote || (j.location || '').toLowerCase().includes('remote')).length;
  const withSalary = jobs.filter(j => j.salaryINR > 0).length;
  const avgScore = jobs.length ? Math.round(jobs.reduce((s, j) => s + (j.score || 0), 0) / jobs.length / 2.5) : 0;

  return (
    <div className="min-h-screen" style={{ background: '#000' }}>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#1E1E1E', border: '1px solid #2A2A2A' }}>
              <Bookmark className="w-5 h-5 text-[#60a5fa]" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">Saved Jobs</h1>
              <p className="text-xs text-[#6B6B6B]">{jobs.length} job{jobs.length !== 1 ? 's' : ''} saved</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={load} className="btn btn-ghost text-xs py-2 gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />Refresh
            </button>
            <Link to="/search" className="btn btn-primary text-xs gap-1.5">
              <Search className="w-3.5 h-3.5" />Find More Jobs
            </Link>
          </div>
        </div>

        {/* Stats row */}
        {!loading && jobs.length > 0 && (
          <div className="grid grid-cols-3 gap-3 animate-fade-up">
            {[
              { label: 'Remote', value: remoteCount, color: '#c084fc' },
              { label: 'With Salary', value: withSalary, color: '#4ade80' },
              { label: 'Avg AI Match', value: `${avgScore}%`, color: '#fbbf24' },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-xl p-4 text-center" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
                <p className="text-2xl font-extrabold" style={{ color }}>{value}</p>
                <p className="text-xs text-[#6B6B6B] mt-1">{label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters / Sort */}
        {!loading && jobs.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center animate-fade-up">
            {/* Search filter */}
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6B6B6B]" />
              <input value={filter} onChange={e => setFilter(e.target.value)}
                placeholder="Filter by title or company…"
                className="input text-sm py-2 pl-9 pr-8" />
              {filter && (
                <button onClick={() => setFilter('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#444] hover:text-[#BFBFBF]">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {/* Sort */}
            <div className="relative">
              <button onClick={() => setShowSort(s => !s)}
                className="btn btn-ghost text-xs py-2 gap-1.5">
                {SORT_OPTIONS.find(o => o.value === sort)?.label}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSort ? 'rotate-180' : ''}`} />
              </button>
              {showSort && (
                <div className="absolute right-0 top-full mt-1 rounded-xl overflow-hidden z-20 min-w-[160px]"
                  style={{ background: '#161616', border: '1px solid #2A2A2A', boxShadow: '0 8px 32px rgba(0,0,0,.6)' }}>
                  {SORT_OPTIONS.map(o => (
                    <button key={o.value} onClick={() => { setSort(o.value); setShowSort(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm transition-all"
                      style={{ color: sort === o.value ? '#fff' : '#6B6B6B', background: sort === o.value ? 'rgba(255,255,255,.05)' : 'transparent' }}
                      onMouseEnter={e => { if (sort !== o.value) e.currentTarget.style.background = 'rgba(255,255,255,.03)'; }}
                      onMouseLeave={e => { if (sort !== o.value) e.currentTarget.style.background = 'transparent'; }}>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-[#444] ml-auto">{sorted.length} result{sorted.length !== 1 ? 's' : ''}</p>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <GridSkeleton count={6} />
        ) : jobs.length === 0 ? (
          <div className="text-center py-24 animate-fade-up">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6"
              style={{ background: '#111', border: '1px solid #2A2A2A' }}>
              <Bookmark className="w-9 h-9 text-[#2A2A2A]" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">No saved jobs yet</h2>
            <p className="text-sm text-[#6B6B6B] mb-6">Search for jobs and click the bookmark icon to save them here</p>
            <Link to="/search" className="btn btn-primary gap-2">
              <Search className="w-4 h-4" />Start Searching
            </Link>
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-[#6B6B6B] text-sm">No jobs match your filter</p>
            <button onClick={() => setFilter('')} className="btn btn-ghost text-xs mt-3">Clear filter</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sorted.map((job, i) => (
              <div key={job._id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <SavedCard job={job} onRemove={handleRemove} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
