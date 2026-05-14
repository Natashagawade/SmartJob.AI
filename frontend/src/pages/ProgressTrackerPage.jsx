import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
} from 'recharts';
import {
  Github, Code2, Trophy, Award, Linkedin, BookOpen,
  Zap, RefreshCw, Save, ChevronRight, TrendingUp, Star,
  CheckCircle2, Circle, Target, BarChart3,
} from 'lucide-react';
import {
  getProgressProfile, saveProgressProfile,
  analyzeProgress, getProgressHistory, updateProgressCerts,
} from '../services/api';

/* ─── Default cert list ───────────────────────────────────────────────── */
const DEFAULT_CERTS = [
  { name: 'AWS Cloud Practitioner', category: 'AWS',  completionPercentage: 0 },
  { name: 'SAP Fundamentals',       category: 'SAP',  completionPercentage: 0 },
  { name: 'DSA Roadmap (450 Qs)',   category: 'DSA',  completionPercentage: 0 },
  { name: 'GATE Preparation',       category: 'GATE', completionPercentage: 0 },
];

const CERT_COLORS = { AWS: '#f97316', SAP: '#3b82f6', DSA: '#8b5cf6', GATE: '#10b981', Other: '#6b7280' };

/* ─── Score card ────────────────────────────────────────────────────────── */
function ScoreCard({ icon: Icon, label, score, max = 100, color, detail }) {
  const pct = Math.min(Math.round((score / max) * 100), 100);
  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}22` }}>
            <Icon className="w-4 h-4" style={{ color }} />
          </div>
          <span className="text-sm font-semibold" style={{ color: 'var(--text-2)' }}>{label}</span>
        </div>
        <span className="text-xl font-bold" style={{ color }}>{score}</span>
      </div>
      <div className="w-full h-1.5 rounded-full" style={{ background: 'var(--bg-3)' }}>
        <div className="h-1.5 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }} />
      </div>
      {detail && <p className="text-xs" style={{ color: 'var(--text-3)' }}>{detail}</p>}
    </div>
  );
}

/* ─── Readiness Gauge ───────────────────────────────────────────────────── */
function ReadinessGauge({ score }) {
  const angle = -180 + (score / 100) * 180;
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : score >= 25 ? '#f97316' : '#ef4444';
  const label = score >= 75 ? 'Placement Ready' : score >= 50 ? 'Good Progress' : score >= 25 ? 'Keep Going' : 'Just Starting';
  return (
    <div className="card p-6 flex flex-col items-center gap-3">
      <div className="flex items-center gap-2 mb-1">
        <Target className="w-4 h-4" style={{ color: 'var(--text-3)' }} />
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>Placement Readiness</span>
      </div>
      <svg viewBox="0 0 200 110" className="w-48">
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="var(--bg-3)" strokeWidth="16" strokeLinecap="round" />
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="16"
          strokeLinecap="round" strokeDasharray={`${(score / 100) * 251.2} 251.2`} />
        <g transform={`rotate(${angle}, 100, 100)`}>
          <line x1="100" y1="100" x2="100" y2="28" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="100" r="6" fill={color} />
        </g>
        <text x="100" y="90" textAnchor="middle" fontSize="28" fontWeight="800" fill={color}>{score}</text>
        <text x="100" y="108" textAnchor="middle" fontSize="10" fill="var(--text-3)">{label}</text>
      </svg>
    </div>
  );
}

/* ─── Cert item ─────────────────────────────────────────────────────────── */
function CertItem({ cert, index, onChange }) {
  const color = CERT_COLORS[cert.category] || CERT_COLORS.Other;
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)' }}>
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}22` }}>
        <BookOpen className="w-4 h-4" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>{cert.name}</p>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--border)' }}>
            <div className="h-1 rounded-full transition-all" style={{ width: `${cert.completionPercentage}%`, background: color }} />
          </div>
          <span className="text-[10px] font-bold" style={{ color }}>{cert.completionPercentage}%</span>
        </div>
      </div>
      <input type="range" min="0" max="100" value={cert.completionPercentage}
        onChange={e => onChange(index, Number(e.target.value))}
        className="w-20 accent-current" style={{ accentColor: color }} />
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────────── */
export default function ProgressTrackerPage() {
  const [profile, setProfile] = useState({
    usernames: { github: '', leetcode: '', codechef: '', hackerrank: '' },
    linkedin: { headline: '', skills: [], summary: '' },
    certifications: DEFAULT_CERTS,
  });
  const [skillsInput, setSkillsInput] = useState('');
  const [results, setResults] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('overview'); // overview | certs | history

  /* Load saved profile */
  useEffect(() => {
    (async () => {
      try {
        const { data } = await getProgressProfile();
        if (data?.data?.usernames) {
          const d = data.data;
          setProfile({
            usernames: d.usernames || { github: '', leetcode: '', codechef: '', hackerrank: '' },
            linkedin: d.linkedin || { headline: '', skills: [], summary: '' },
            certifications: d.certifications?.length ? d.certifications : DEFAULT_CERTS,
          });
          setSkillsInput((d.linkedin?.skills || []).join(', '));
        }
      } catch (_) {}
    })();
    (async () => {
      try {
        const { data } = await getProgressHistory();
        if (data?.history?.length) setHistory(data.history);
      } catch (_) {}
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...profile,
        linkedin: { ...profile.linkedin, skills: skillsInput.split(',').map(s => s.trim()).filter(Boolean) },
      };
      await saveProgressProfile(payload);
      toast.success('Profile saved!');
    } catch (e) { toast.error(e?.response?.data?.error || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      await handleSave();
      const { data } = await analyzeProgress();
      setResults(data);
      if (data.history?.length) setHistory(data.history);
      toast.success('Analysis complete!');
    } catch (e) { toast.error(e?.response?.data?.error || 'Analysis failed'); }
    finally { setLoading(false); }
  };

  const handleCertChange = useCallback((index, value) => {
    setProfile(p => {
      const certs = [...p.certifications];
      certs[index] = { ...certs[index], completionPercentage: value };
      return { ...p, certifications: certs };
    });
  }, []);

  const handleCertSave = async () => {
    try {
      await updateProgressCerts({ certifications: profile.certifications });
      toast.success('Certifications saved!');
    } catch (e) { toast.error('Failed to save certifications'); }
  };

  /* Radar data */
  const radarData = results ? [
    { subject: 'GitHub',    value: results.githubScore      || 0 },
    { subject: 'LeetCode',  value: results.leetcodeScore    || 0 },
    { subject: 'CodeChef',  value: results.codechefScore    || 0 },
    { subject: 'HackerRank',value: results.hackerrankScore  || 0 },
    { subject: 'LinkedIn',  value: results.linkedinScore    || 0 },
    { subject: 'Certs',     value: results.certificationProgress?.averageCompletion || 0 },
  ] : [];

  const historyChartData = history.slice(-10).map((h, i) => ({
    name: `W${i + 1}`,
    score: h.overallReadinessScore || 0,
  }));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6" style={{ color: '#8b5cf6' }} />
            Student Progress Tracker
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-3)' }}>
            Track coding platforms, GitHub, certifications & LinkedIn — get your Placement Readiness Score.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleSave} disabled={saving} className="btn btn-ghost gap-2 text-xs">
            <Save className="w-3.5 h-3.5" />{saving ? 'Saving…' : 'Save Profile'}
          </button>
          <button onClick={handleAnalyze} disabled={loading} className="btn btn-primary gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Analyzing…' : 'Analyze Now'}
          </button>
        </div>
      </div>

      {/* Profile Input Form */}
      <div className="card p-6 space-y-5">
        <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>Platform Usernames</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { key: 'github',    label: 'GitHub',    icon: Github,   ph: 'octocat' },
            { key: 'leetcode',  label: 'LeetCode',  icon: Code2,    ph: 'neal_wu' },
            { key: 'codechef',  label: 'CodeChef',  icon: Trophy,   ph: 'tourist' },
            { key: 'hackerrank',label: 'HackerRank',icon: Award,    ph: 'username' },
          ].map(({ key, label, icon: Icon, ph }) => (
            <div key={key} className="space-y-1">
              <label className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-2)' }}>
                <Icon className="w-3.5 h-3.5" />{label}
              </label>
              <input className="input" placeholder={ph}
                value={profile.usernames[key] || ''}
                onChange={e => setProfile(p => ({ ...p, usernames: { ...p.usernames, [key]: e.target.value } }))} />
            </div>
          ))}
        </div>

        <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-3)' }}>LinkedIn Info</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-2)' }}>
                <Linkedin className="w-3.5 h-3.5" />Headline
              </label>
              <input className="input" placeholder="e.g. Full Stack Developer | Open to Work"
                value={profile.linkedin.headline || ''}
                onChange={e => setProfile(p => ({ ...p, linkedin: { ...p.linkedin, headline: e.target.value } }))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold" style={{ color: 'var(--text-2)' }}>Skills (comma-separated)</label>
              <input className="input" placeholder="Python, React, AWS, Docker…"
                value={skillsInput}
                onChange={e => setSkillsInput(e.target.value)} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold" style={{ color: 'var(--text-2)' }}>About / Summary</label>
              <textarea className="input resize-none" rows={3} placeholder="Brief summary of your profile…"
                value={profile.linkedin.summary || ''}
                onChange={e => setProfile(p => ({ ...p, linkedin: { ...p.linkedin, summary: e.target.value } }))} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', width: 'fit-content' }}>
        {[['overview','Overview'], ['certs','Certifications'], ['history','History']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: tab === id ? 'var(--bg-0)' : 'transparent',
              color: tab === id ? 'var(--text)' : 'var(--text-3)',
              border: tab === id ? '1px solid var(--border)' : '1px solid transparent',
            }}>{label}</button>
        ))}
      </div>

      {/* ── Overview tab ── */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {results ? (
            <>
              {/* Score Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                <ScoreCard icon={Github}    label="GitHub Strength"    score={results.githubScore}     color="#8b5cf6"
                  detail={`${results.details?.github?.repoCount ?? 0} repos · ${results.details?.github?.commitFrequency ?? 0} commits/30d`} />
                <ScoreCard icon={Code2}     label="LeetCode"           score={results.leetcodeScore}   color="#f59e0b"
                  detail={`${results.details?.leetcode?.problemsSolved ?? 0} solved · Rating ${results.details?.leetcode?.contestRating ?? 0}`} />
                <ScoreCard icon={Trophy}    label="CodeChef"           score={results.codechefScore}   color="#ef4444"
                  detail={`Rating ${results.details?.codechef?.rating ?? 0} · ${results.details?.codechef?.stars ?? 0}★`} />
                <ScoreCard icon={Award}     label="HackerRank"         score={results.hackerrankScore} color="#10b981"
                  detail={`${results.details?.hackerrank?.badges ?? 0} badges · ${results.details?.hackerrank?.verifiedSkills?.length ?? 0} verified`} />
                <ScoreCard icon={Linkedin}  label="LinkedIn"           score={results.linkedinScore}   color="#3b82f6"
                  detail={results.details?.linkedin?.strengthEstimate ?? ''} />
                <ScoreCard icon={BookOpen}  label="Certifications"     score={results.certificationProgress?.averageCompletion ?? 0} color="#f97316"
                  detail={`${profile.certifications.length} tracked`} />
              </div>

              {/* Gauge + Radar */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ReadinessGauge score={results.overallReadinessScore || 0} />
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-3)' }}>Skill Radar</p>
                  <ResponsiveContainer width="100%" height={220}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="var(--border)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-3)', fontSize: 11 }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.25} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* LinkedIn suggestions */}
              {results.details?.linkedin?.missingKeywords?.length > 0 && (
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-3)' }}>LinkedIn — Suggested Keywords to Add</p>
                  <div className="flex flex-wrap gap-2">
                    {results.details.linkedin.missingKeywords.map(kw => (
                      <span key={kw} className="badge text-xs px-3 py-1" style={{ background: 'rgba(59,130,246,.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,.2)' }}>
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Languages */}
              {results.details?.github?.topLanguages?.length > 0 && (
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-3)' }}>Top GitHub Languages</p>
                  <div className="flex flex-wrap gap-2">
                    {results.details.github.topLanguages.map((l, i) => (
                      <span key={l} className="badge px-3 py-1 text-xs font-bold" style={{
                        background: ['#8b5cf6','#3b82f6','#10b981','#f59e0b','#ef4444'][i % 5] + '22',
                        color: ['#8b5cf6','#3b82f6','#10b981','#f59e0b','#ef4444'][i % 5],
                        border: `1px solid ${['#8b5cf6','#3b82f6','#10b981','#f59e0b','#ef4444'][i % 5]}33`,
                      }}>{l}</span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card p-12 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center animate-pulse"
                style={{ background: 'rgba(139,92,246,.1)', border: '1px solid rgba(139,92,246,.2)' }}>
                <Zap className="w-8 h-8" style={{ color: '#8b5cf6' }} />
              </div>
              <p className="font-semibold" style={{ color: 'var(--text-2)' }}>Enter your usernames above and click Analyze Now</p>
              <p className="text-sm" style={{ color: 'var(--text-3)' }}>We'll fetch your stats from GitHub, LeetCode, CodeChef & HackerRank and generate your Placement Readiness Score.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Certifications tab ── */}
      {tab === 'certs' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>Certification Progress</h2>
            <button onClick={handleCertSave} className="btn btn-ghost text-xs gap-1">
              <Save className="w-3 h-3" />Save
            </button>
          </div>
          <div className="space-y-3">
            {profile.certifications.map((cert, i) => (
              <CertItem key={i} cert={cert} index={i} onChange={handleCertChange} />
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: '#10b981' }} />
            <span className="text-xs" style={{ color: 'var(--text-3)' }}>
              Average completion: <strong style={{ color: 'var(--text)' }}>
                {Math.round(profile.certifications.reduce((s, c) => s + c.completionPercentage, 0) / (profile.certifications.length || 1))}%
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* ── History tab ── */}
      {tab === 'history' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>Readiness Score History</h2>
          {historyChartData.length > 1 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={historyChartData}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fill: 'var(--text-3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', fontSize: 12 }} />
                <Area type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={2} fill="url(#scoreGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <TrendingUp className="w-10 h-10" style={{ color: 'var(--border)' }} />
              <p className="text-sm" style={{ color: 'var(--text-3)' }}>Run at least 2 analyses to see your progress over time.</p>
            </div>
          )}
          {history.length > 0 && (
            <div className="space-y-2">
              {[...history].reverse().slice(0, 8).map((h, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-2 rounded-xl" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)' }}>
                  <span className="text-xs" style={{ color: 'var(--text-3)' }}>{new Date(h.takenAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-3">
                    {[['GH', h.githubScore, '#8b5cf6'], ['LC', h.leetcodeScore, '#f59e0b'], ['CC', h.codechefScore, '#ef4444'], ['HR', h.hackerrankScore, '#10b981']].map(([lbl, val, col]) => (
                      <span key={lbl} className="text-[10px] font-bold" style={{ color: col }}>{lbl}: {val}</span>
                    ))}
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(139,92,246,.15)', color: '#8b5cf6' }}>
                      {h.overallReadinessScore}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
