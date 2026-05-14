import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { analyzeATS } from '../services/api';
import {
  ScanText, Upload, FileText, CheckCircle2, XCircle,
  AlertTriangle, Lightbulb, RefreshCw, ChevronRight,
} from 'lucide-react';

/* ─── Score Gauge ───────────────────────────────────────────────────────── */
function ATSGauge({ score }) {
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : score >= 25 ? '#f97316' : '#ef4444';
  const label = score >= 75 ? 'ATS Optimized' : score >= 50 ? 'Moderate Fit' : score >= 25 ? 'Needs Work' : 'Low Compatibility';
  return (
    <div className="card p-6 flex flex-col items-center gap-2">
      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>ATS Score</p>
      <svg viewBox="0 0 200 110" className="w-44">
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="var(--bg-3)" strokeWidth="16" strokeLinecap="round" />
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="16"
          strokeLinecap="round" strokeDasharray={`${(score / 100) * 251.2} 251.2`} />
        <text x="100" y="88" textAnchor="middle" fontSize="30" fontWeight="800" fill={color}>{score}</text>
        <text x="100" y="106" textAnchor="middle" fontSize="10" fill="var(--text-3)">{label}</text>
      </svg>
    </div>
  );
}

/* ─── Progress Bar ──────────────────────────────────────────────────────── */
function ProgressBar({ label, value, color }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span style={{ color: 'var(--text-2)' }}>{label}</span>
        <span className="font-bold" style={{ color }}>{value}%</span>
      </div>
      <div className="w-full h-2 rounded-full" style={{ background: 'var(--bg-3)' }}>
        <div className="h-2 rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────────── */
export default function ATSCheckerPage() {
  const [jd, setJd]           = useState('');
  const [file, setFile]       = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const onDrop = useCallback(accepted => {
    if (accepted[0]) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'] }, maxFiles: 1,
  });

  const handleAnalyze = async () => {
    if (!file)    return toast.error('Please upload a resume PDF.');
    if (!jd.trim()) return toast.error('Please paste a job description.');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      fd.append('jobDescription', jd);
      const { data } = await analyzeATS(fd);
      setResults(data);
      toast.success('ATS analysis complete!');
    } catch (e) { toast.error(e?.response?.data?.error || 'Analysis failed'); }
    finally { setLoading(false); }
  };

  const reset = () => { setFile(null); setJd(''); setResults(null); };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ScanText className="w-6 h-6" style={{ color: '#3b82f6' }} />
            AI Resume ATS Checker
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-3)' }}>
            Upload your resume + paste a job description to get your ATS compatibility score and improvement tips.
          </p>
        </div>
        {results && (
          <button onClick={reset} className="btn btn-ghost text-xs gap-2">
            <RefreshCw className="w-3.5 h-3.5" />New Analysis
          </button>
        )}
      </div>

      {!results ? (
        /* ── Input panel ── */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Resume Upload */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
              1 — Upload Resume (PDF)
            </label>
            <div {...getRootProps()} className="card p-8 flex flex-col items-center gap-3 cursor-pointer transition-all"
              style={{ borderStyle: 'dashed', borderColor: isDragActive ? '#3b82f6' : 'var(--border-2)', background: isDragActive ? 'rgba(59,130,246,.05)' : 'var(--bg-2)' }}>
              <input {...getInputProps()} />
              {file ? (
                <>
                  <FileText className="w-8 h-8" style={{ color: '#3b82f6' }} />
                  <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{file.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>{(file.size / 1024).toFixed(1)} KB · Click to replace</p>
                </>
              ) : (
                <>
                  <Upload className="w-8 h-8" style={{ color: 'var(--text-3)' }} />
                  <p className="text-sm" style={{ color: 'var(--text-2)' }}>Drag & drop or click to upload</p>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>PDF only · Max 5 MB</p>
                </>
              )}
            </div>
          </div>

          {/* JD Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
              2 — Paste Job Description
            </label>
            <textarea className="input resize-none" rows={10} placeholder="Paste the full job description here…"
              value={jd} onChange={e => setJd(e.target.value)} />
          </div>

          <div className="lg:col-span-2 flex justify-center">
            <button onClick={handleAnalyze} disabled={loading} className="btn btn-primary px-10 gap-2">
              <ScanText className={`w-4 h-4 ${loading ? 'animate-pulse' : ''}`} />
              {loading ? 'Analyzing Resume…' : 'Analyze Resume'}
            </button>
          </div>
        </div>
      ) : (
        /* ── Results panel ── */
        <div className="space-y-5 animate-fade-up">
          {/* Score row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <ATSGauge score={results.atsScore} />

            <div className="card p-5 space-y-4 sm:col-span-2">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>Score Breakdown</p>
              <ProgressBar label="Keyword Match"          value={results.keywordMatchPercentage} color="#3b82f6" />
              <ProgressBar label="Resume Structure"       value={results.structureScore || 0}    color="#8b5cf6" />
              <div className="text-xs pt-1" style={{ color: 'var(--text-3)' }}>
                Matched <span className="font-bold" style={{ color: 'var(--text)' }}>{results.matchedKeywords?.length}</span> of{' '}
                <span className="font-bold" style={{ color: 'var(--text)' }}>{results.totalJdKeywords}</span> JD keywords
              </div>
            </div>
          </div>

          {/* Keywords row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Matched */}
            <div className="card p-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#10b981' }}>
                <CheckCircle2 className="w-3.5 h-3.5" />Matched Keywords ({results.matchedKeywords?.length})
              </p>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                {results.matchedKeywords?.map(kw => (
                  <span key={kw} className="badge text-xs px-2.5 py-1"
                    style={{ background: 'rgba(16,185,129,.12)', color: '#10b981', border: '1px solid rgba(16,185,129,.25)' }}>{kw}</span>
                ))}
              </div>
            </div>

            {/* Missing */}
            <div className="card p-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#ef4444' }}>
                <XCircle className="w-3.5 h-3.5" />Missing Keywords ({results.missingKeywords?.length})
              </p>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                {results.missingKeywords?.map(kw => (
                  <span key={kw} className="badge text-xs px-2.5 py-1"
                    style={{ background: 'rgba(239,68,68,.1)', color: '#f87171', border: '1px solid rgba(239,68,68,.2)' }}>{kw}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Missing Sections */}
          {results.missingSections?.length > 0 && (
            <div className="card p-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#f59e0b' }}>
                <AlertTriangle className="w-3.5 h-3.5" />Missing Resume Sections
              </p>
              <div className="flex flex-wrap gap-2">
                {results.missingSections.map(sec => (
                  <span key={sec} className="badge px-3 py-1 capitalize text-xs"
                    style={{ background: 'rgba(245,158,11,.12)', color: '#f59e0b', border: '1px solid rgba(245,158,11,.25)' }}>
                    {sec}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Suggestions */}
          <div className="card p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#8b5cf6' }}>
              <Lightbulb className="w-3.5 h-3.5" />Improvement Suggestions
            </p>
            <ul className="space-y-2">
              {results.suggestions?.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text-2)' }}>
                  <ChevronRight className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#8b5cf6' }} />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
