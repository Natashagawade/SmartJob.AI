import React, { useCallback, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Link } from 'react-router-dom';
import {
  Upload, CheckCircle, Loader2, FileText, Brain, Target, TrendingUp,
  Award, ChevronRight, RefreshCw, Briefcase, Lightbulb, Star, X, Search
} from 'lucide-react';
import { uploadResume, getResumeAnalysis } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function CircleScore({ score, size = 120, strokeWidth = 10 }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 70 ? '#4ade80' : score >= 50 ? '#fbbf24' : '#f87171';
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1E1E1E" strokeWidth={strokeWidth} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 1s ease-in-out' }} />
      <text x="50%" y="50%" textAnchor="middle" dy="0.35em"
        style={{ fill: color, fontSize: size / 4.5, fontWeight: 800, transform: 'rotate(90deg)', transformOrigin: '50% 50%' }}>
        {score}
      </text>
    </svg>
  );
}

function Tag({ text, color = '#6B6B6B', bg = '#1E1E1E', border = '#2A2A2A' }) {
  return (
    <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: bg, border: `1px solid ${border}`, color }}>
      {text}
    </span>
  );
}

function Section({ icon: Icon, title, children, color = '#BFBFBF' }) {
  return (
    <div className="rounded-2xl p-5" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4" style={{ color }} />
        <h3 className="text-sm font-bold text-white">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export default function ResumePage() {
  const { refreshUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const loadAnalysis = async () => {
    try {
      const r = await getResumeAnalysis();
      setData(r.data);
    } catch {
      // No resume yet — that's fine
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAnalysis(); }, []);

  const onDrop = useCallback(async files => {
    const file = files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { toast.error('PDF files only'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const r = await uploadResume(fd);
      setData({
        keywords: r.data.keywords || [],
        analysis: r.data.analysis || null,
        uploadedAt: new Date().toISOString(),
        hasResume: true,
      });
      toast.success(r.data.message || `✅ ${r.data.count} keywords extracted`);
      refreshUser();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [refreshUser]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'] }, maxFiles: 1, disabled: uploading,
  });

  const analysis = data?.analysis;
  const keywords = data?.keywords || [];
  const hasResume = data?.hasResume;

  const atsScore = analysis?.ats_score ?? null;
  const atsColor = atsScore >= 70 ? '#4ade80' : atsScore >= 50 ? '#fbbf24' : '#f87171';
  const atsLabel = atsScore >= 70 ? 'Strong' : atsScore >= 50 ? 'Average' : 'Needs Work';

  return (
    <div className="min-h-screen" style={{ background: '#000' }}>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">

        {/* Header */}
        <div className="animate-fade-up">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#1E1E1E', border: '1px solid #2A2A2A' }}>
              <Brain className="w-5 h-5 text-[#a78bfa]" />
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Resume Scanner</h1>
          </div>
          <p className="text-sm text-[#6B6B6B] mt-1 ml-12">
            Upload your PDF resume for AI-powered keyword extraction, ATS score, and personalized career insights
          </p>
        </div>

        {/* Upload zone */}
        <div
          {...getRootProps()}
          className="rounded-2xl p-10 text-center cursor-pointer transition-all duration-300"
          style={{
            border: `2px dashed ${isDragActive ? '#a78bfa' : uploading ? '#3A3A3A' : '#2A2A2A'}`,
            background: isDragActive ? 'rgba(167,139,250,.06)' : 'rgba(255,255,255,.01)',
          }}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center transition-all"
              style={{ background: isDragActive ? 'rgba(167,139,250,.15)' : '#161616', border: `1px solid ${isDragActive ? 'rgba(167,139,250,.4)' : '#2A2A2A'}` }}>
              {uploading ? <Loader2 className="w-7 h-7 text-[#a78bfa] animate-spin" /> : <Upload className="w-7 h-7 text-[#a78bfa]" />}
            </div>
            <div>
              <p className="font-bold text-white text-base">
                {uploading ? 'Analyzing your resume with AI…' : isDragActive ? 'Drop your PDF here' : hasResume ? 'Upload a new resume' : 'Upload your resume'}
              </p>
              <p className="text-sm text-[#6B6B6B] mt-1">Drag & drop or click to browse · PDF · Max 5MB</p>
            </div>
            {!uploading && (
              <div className="flex flex-wrap gap-2 justify-center mt-1">
                {['🔑 Keyword Extraction', '🧠 AI Analysis', '📊 ATS Score', '💡 Improvement Tips'].map(t => (
                  <span key={t} className="text-xs px-3 py-1.5 rounded-full" style={{ background: '#1A1A1A', border: '1px solid #2A2A2A', color: '#6B6B6B' }}>{t}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="text-center py-10">
            <Loader2 className="w-8 h-8 animate-spin text-[#444] mx-auto" />
            <p className="text-sm text-[#444] mt-3">Loading analysis…</p>
          </div>
        )}

        {/* No resume yet */}
        {!loading && !hasResume && (
          <div className="rounded-2xl p-10 text-center animate-fade-up" style={{ border: '1px solid #1E1E1E', background: '#0A0A0A' }}>
            <FileText className="w-12 h-12 text-[#2A2A2A] mx-auto mb-4" />
            <p className="text-[#6B6B6B] text-sm">No resume uploaded yet. Drop your PDF above to get started.</p>
          </div>
        )}

        {/* Analysis results */}
        {!loading && hasResume && (
          <div className="space-y-5 animate-fade-up">

            {/* Row 1: ATS Score + Profile Summary */}
            <div className="grid md:grid-cols-3 gap-5">

              {/* ATS Score */}
              {atsScore !== null && (
                <div className="rounded-2xl p-6 flex flex-col items-center justify-center" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
                  <p className="text-[10px] font-bold tracking-widest uppercase text-[#444] mb-4">ATS Score</p>
                  <CircleScore score={atsScore} />
                  <p className="text-sm font-bold mt-3" style={{ color: atsColor }}>{atsLabel}</p>
                  <p className="text-xs text-[#6B6B6B] text-center mt-1">Applicant Tracking System compatibility</p>
                </div>
              )}

              {/* Summary card */}
              {analysis && (
                <div className="md:col-span-2 rounded-2xl p-5 space-y-4" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#60a5fa]" />
                      <h3 className="text-sm font-bold text-white">Profile Summary</h3>
                    </div>
                    {data?.uploadedAt && (
                      <span className="text-xs text-[#444]">
                        Scanned {new Date(data.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    )}
                  </div>
                  {analysis.name && <p className="text-lg font-bold text-white">{analysis.name}</p>}
                  {analysis.role && <p className="text-sm text-[#a78bfa] font-medium">{analysis.role}</p>}
                  {analysis.summary && <p className="text-sm text-[#BFBFBF] leading-relaxed">{analysis.summary}</p>}
                  <div className="flex flex-wrap gap-3 text-sm pt-1">
                    {analysis.experience_years > 0 && (
                      <div className="flex items-center gap-1.5 text-[#6B6B6B]">
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>{analysis.experience_years} yrs experience</span>
                      </div>
                    )}
                    {analysis.education && (
                      <div className="flex items-center gap-1.5 text-[#6B6B6B]">
                        <Award className="w-3.5 h-3.5" />
                        <span>{analysis.education}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* If no AI analysis, show keyword count only */}
              {!analysis && hasResume && (
                <div className="md:col-span-2 rounded-2xl p-5 flex flex-col items-center justify-center gap-2 text-center" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
                  <CheckCircle className="w-8 h-8 text-[#4ade80]" />
                  <p className="text-white font-bold">{keywords.length} Keywords Extracted</p>
                  <p className="text-xs text-[#6B6B6B]">Basic scan complete. Add an OpenAI API key for full AI analysis.</p>
                </div>
              )}
            </div>

            {/* Row 2: Strengths + Suggested Roles */}
            {analysis && (
              <div className="grid md:grid-cols-2 gap-5">
                <Section icon={Star} title="Key Strengths" color="#fbbf24">
                  <div className="space-y-2">
                    {(analysis.strengths || []).map((s, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-sm text-[#BFBFBF]">
                        <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: '#fbbf24' }} />
                        {s}
                      </div>
                    ))}
                  </div>
                </Section>

                <Section icon={Target} title="Suggested Job Roles" color="#60a5fa">
                  <div className="space-y-2">
                    {(analysis.suggested_roles || []).map((role, i) => (
                      <Link key={i} to={`/search?role=${encodeURIComponent(role)}`}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl group transition-all"
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.04)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-3.5 h-3.5 text-[#444] group-hover:text-[#60a5fa] transition-colors" />
                          <span className="text-sm text-[#BFBFBF] group-hover:text-white transition-colors">{role}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-[#444] group-hover:text-[#60a5fa] transition-colors">
                          <Search className="w-3 h-3" />
                          <span>Search</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </Section>
              </div>
            )}

            {/* Row 3: Skills + Improvements */}
            <div className="grid md:grid-cols-2 gap-5">
              <Section icon={Brain} title={`Extracted Skills (${keywords.length})`} color="#a78bfa">
                <div className="flex flex-wrap gap-1.5">
                  {keywords.slice(0, 40).map(kw => (
                    <Tag key={kw} text={kw} color="#BFBFBF" bg="#1A1A1A" border="#2A2A2A" />
                  ))}
                  {keywords.length > 40 && (
                    <span className="text-xs text-[#444] self-center">+{keywords.length - 40} more</span>
                  )}
                </div>
              </Section>

              {analysis?.improvements ? (
                <Section icon={Lightbulb} title="Improvement Tips" color="#4ade80">
                  <div className="space-y-3">
                    {(analysis.improvements || []).map((tip, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold" style={{ background: 'rgba(74,222,128,.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,.2)' }}>{i + 1}</div>
                        <p className="text-sm text-[#BFBFBF]">{tip}</p>
                      </div>
                    ))}
                  </div>
                </Section>
              ) : (
                <Section icon={TrendingUp} title="Next Steps" color="#4ade80">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 text-sm text-[#BFBFBF]">
                      <Search className="w-4 h-4 text-[#4ade80]" />
                      <span>Search jobs matched to your skills</span>
                    </div>
                    <Link to="/search" className="btn btn-primary w-full text-sm gap-2 mt-2">
                      <Search className="w-4 h-4" /> Find Matching Jobs
                    </Link>
                  </div>
                </Section>
              )}
            </div>

            {/* Re-upload prompt */}
            <div className="flex items-center justify-center gap-2 text-xs text-[#444] pt-2">
              <RefreshCw className="w-3 h-3" />
              <span>Want to re-scan? Drop a new PDF in the upload zone above</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
