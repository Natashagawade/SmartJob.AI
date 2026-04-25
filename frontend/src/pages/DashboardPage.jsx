import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboard, deleteHistory, clearHistory } from '../services/api';
import AnalyticsTile from '../components/dashboard/AnalyticsTile';
import RecommendCard from '../components/dashboard/RecommendCard';
import { Bone } from '../components/ui/Skeleton';
import {
  Bookmark, TrendingUp, BarChart2, User, Wifi, Activity,
  Search, Clock, ChevronRight, Zap, Plus, FileText, Trash2, X, Brain
} from 'lucide-react';
import toast from 'react-hot-toast';

const TILE_CONFIG = [
  { key: 'jobsSaved',           label: 'Jobs Saved',             icon: Bookmark,   color: '#60a5fa', live: true },
  { key: 'jobsApplied',         label: 'Jobs Applied',           icon: TrendingUp, color: '#4ade80', live: true },
  { key: 'avgMatchScore',       label: 'Avg Match Score',        icon: BarChart2,  color: '#a78bfa', suffix: '%' },
  { key: 'profileStrength',     label: 'Profile Strength',       icon: User,       color: '#fb923c', suffix: '%' },
  { key: 'remoteJobsAvailable', label: 'Remote Jobs Saved',      icon: Wifi,       color: '#38bdf8', live: true },
  { key: 'marketDemandIndex',   label: 'Market Demand',          icon: Activity,   color: '#f472b6', live: true },
];

function SectionHeader({ icon: Icon, title, to, linkLabel, action, actionLabel, actionIcon: ActionIcon }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-[#BFBFBF]" />
        <h2 className="text-sm font-bold text-white">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        {action && actionLabel && (
          <button onClick={action} className="flex items-center gap-1 text-xs text-[#444] hover:text-[#f87171] transition-colors">
            {ActionIcon && <ActionIcon className="w-3 h-3" />}{actionLabel}
          </button>
        )}
        {to && (
          <Link to={to} className="flex items-center gap-1 text-xs text-[#6B6B6B] hover:text-white transition-colors">
            {linkLabel || 'View all'} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, dbUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();

  const load = async () => {
    try {
      const r = await getDashboard();
      setData(r.data);
      setHistory(r.data.history || []);
    } catch {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const name = data?.user?.displayName || dbUser?.displayName || user?.displayName || 'there';
  const photo = data?.user?.photoURL || dbUser?.photoURL || user?.photoURL;
  const kwCount = (data?.user?.resumeKeywords || []).length;

  const handleDeleteHistory = async (id) => {
    try {
      await deleteHistory(id);
      setHistory(prev => prev.filter(h => h._id !== id));
      toast.success('Removed');
    } catch {
      toast.error('Failed to remove');
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear all search history?')) return;
    try {
      await clearHistory();
      setHistory([]);
      toast.success('History cleared');
    } catch {
      toast.error('Failed to clear');
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#000' }}>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-up">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src={photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=222&color=fff&size=80`}
                alt="" className="w-14 h-14 rounded-2xl border object-cover" style={{ borderColor: '#2A2A2A' }}
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-black" style={{ background: '#4ade80' }} />
            </div>
            <div>
              <p className="text-xs text-[#6B6B6B] mb-0.5">Welcome back</p>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">{name.split(' ')[0]} 👋</h1>
              <p className="text-xs text-[#6B6B6B]">{data?.user?.email}</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link to="/resume" className="btn btn-ghost gap-2 text-sm">
              <Brain className="w-4 h-4 text-[#a78bfa]" />
              {kwCount > 0 ? `Resume (${kwCount} kw)` : 'Scan Resume'}
            </Link>
            <Link to="/search" className="btn btn-primary gap-2 text-sm">
              <Search className="w-4 h-4" /> Search Jobs
            </Link>
          </div>
        </div>

        {/* ── SECTION A — ANALYTICS TILES ── */}
        <section>
          <p className="section-title mb-5">Analytics Overview
            <span className="ml-2 text-[9px] font-bold tracking-widest text-[#4ade80] uppercase">● Live</span>
          </p>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              {[...Array(6)].map((_, i) => <div key={i} className="rounded-2xl h-28 shimmer" style={{ border: '1px solid #2A2A2A' }} />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              {TILE_CONFIG.map(({ key, label, icon, color, live, suffix }, i) => (
                <AnalyticsTile
                  key={key}
                  icon={icon}
                  label={label}
                  value={data?.analytics?.[key] ?? 0}
                  suffix={suffix || ''}
                  color={color}
                  live={live}
                  delay={i * 60}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── SECTION B — PERSONALIZED RECOMMENDATIONS ── */}
        <section>
          <SectionHeader icon={Zap} title="Recommended for You" to="/search" linkLabel="Search more" />
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="rounded-2xl p-4 space-y-3" style={{ background: '#161616', border: '1px solid #2A2A2A' }}>
                  <Bone className="h-4 w-3/4" /><Bone className="h-3 w-1/2" /><Bone className="h-3 w-2/5" /><Bone className="h-8 w-full rounded-xl" />
                </div>
              ))}
            </div>
          ) : data?.saved?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.saved.map((job, i) => (
                <RecommendCard key={job._id} job={{ ...job, id: job.jobId }} delay={i * 60} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl p-10 text-center" style={{ border: '1px dashed #2A2A2A' }}>
              <Zap className="w-10 h-10 mx-auto mb-3 text-[#333]" />
              <p className="text-sm text-[#6B6B6B] mb-3">Search and save jobs to see personalized recommendations</p>
              <Link to="/search" className="btn btn-primary gap-2 text-sm">
                <Search className="w-4 h-4" /> Start Searching
              </Link>
            </div>
          )}
        </section>

        {/* Bottom two-column */}
        <div className="grid md:grid-cols-2 gap-5">

          {/* Recent Searches with delete */}
          <div className="rounded-2xl p-5" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
            <SectionHeader
              icon={Clock} title="Search History" to="/search" linkLabel="New search"
              action={history.length > 0 ? handleClearHistory : null}
              actionLabel={history.length > 0 ? 'Clear all' : null}
              actionIcon={Trash2}
            />
            {loading ? (
              <div className="space-y-2">{[...Array(3)].map((_, i) => <Bone key={i} className="h-12 w-full rounded-xl" />)}</div>
            ) : history.length > 0 ? (
              <div className="space-y-1">
                {history.slice(0, 8).map(s => (
                  <div key={s._id} className="flex items-center gap-1 group">
                    <button
                      onClick={() => navigate(`/search?role=${encodeURIComponent(s.role)}&loc=${encodeURIComponent(s.location || '')}`)}
                      className="flex-1 flex items-center justify-between px-3 py-2.5 rounded-xl transition-all text-left"
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.03)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="flex items-center gap-2.5">
                        <Search className="w-3.5 h-3.5 text-[#444] shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-[#BFBFBF] group-hover:text-white transition-colors">{s.role}</p>
                          {s.location && <p className="text-xs text-[#444]">{s.location}</p>}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-[#444]">{s.resultsCount} jobs</p>
                        <p className="text-[10px] text-[#333]">{new Date(s.searchedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteHistory(s._id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#333] hover:text-[#f87171] hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Clock className="w-8 h-8 text-[#2A2A2A] mx-auto mb-2" />
                <p className="text-sm text-[#444]">No searches yet</p>
                <Link to="/search" className="text-xs text-[#6B6B6B] hover:text-white mt-1 inline-flex items-center gap-1 transition-colors">
                  Start searching <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          {/* Applied Jobs + Resume card */}
          <div className="space-y-4">
            {/* Application Tracker */}
            <div className="rounded-2xl p-5" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
              <SectionHeader icon={TrendingUp} title="Application Tracker" to="/tracker" linkLabel="View board" />
              {loading ? (
                <div className="space-y-2">{[...Array(3)].map((_, i) => <Bone key={i} className="h-12 w-full rounded-xl" />)}</div>
              ) : data?.applied?.length > 0 ? (
                <div className="space-y-2">
                  {data.applied.map(j => (
                    <div key={j._id} className="flex items-center justify-between px-3 py-2.5 rounded-xl" style={{ background: '#161616', border: '1px solid #2A2A2A' }}>
                      <div>
                        <p className="text-sm font-medium text-white">{j.title}</p>
                        <p className="text-xs text-[#6B6B6B]">{j.company}</p>
                      </div>
                      <span className="badge" style={
                        j.status === 'accepted' ? { background: 'rgba(74,222,128,.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,.2)' } :
                        j.status === 'rejected' ? { background: 'rgba(239,68,68,.1)', color: '#f87171', border: '1px solid rgba(239,68,68,.2)' } :
                        { background: 'rgba(251,191,36,.1)', color: '#fbbf24', border: '1px solid rgba(251,191,36,.2)' }
                      }>{j.status}</span>
                    </div>
                  ))}
                  <Link to="/tracker" className="flex items-center justify-center gap-2 w-full py-2 rounded-xl text-xs text-[#6B6B6B] hover:text-white border border-dashed transition-all hover:border-[#3A3A3A]" style={{ borderColor: '#2A2A2A' }}>
                    <Plus className="w-3.5 h-3.5" />Open Tracker Board
                  </Link>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-[#444] mb-3">No applications tracked yet</p>
                  <Link to="/tracker" className="btn btn-ghost text-xs gap-1.5"><Plus className="w-3.5 h-3.5" />Open Tracker</Link>
                </div>
              )}
            </div>

            {/* Resume Scanner CTA */}
            <Link to="/resume" className="block rounded-2xl p-5 transition-all group"
              style={{ background: 'linear-gradient(135deg, rgba(167,139,250,.08) 0%, rgba(96,165,250,.08) 100%)', border: '1px solid rgba(167,139,250,.2)' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(167,139,250,.4)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(167,139,250,.2)'}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(167,139,250,.15)' }}>
                    <FileText className="w-5 h-5 text-[#a78bfa]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Resume Scanner</p>
                    <p className="text-xs text-[#6B6B6B]">
                      {kwCount > 0 ? `${kwCount} keywords extracted · Re-scan anytime` : 'AI-powered ATS score & career insights'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#444] group-hover:text-[#a78bfa] transition-colors" />
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
