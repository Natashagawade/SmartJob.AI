import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap, Brain, Bell, Bookmark, ArrowRight, BarChart2, KanbanSquare, Bot } from 'lucide-react';

const FEATURES = [
  { icon: BarChart2,    title: 'Analytics Dashboard',  desc: 'Real-time tiles: match scores, profile strength, market demand.' },
  { icon: Brain,        title: 'AI Resume Matching',    desc: 'Upload PDF — jobs ranked by your skills automatically.' },
  { icon: KanbanSquare, title: 'Application Tracker',   desc: 'Drag-and-drop Kanban: Applied → Accepted → Rejected.' },
  { icon: Bot,          title: 'GPT-4o AI Assistant',   desc: 'Career coach powered by OpenAI — ask anything.' },
];

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (user && !loading) navigate('/dashboard'); }, [user, loading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ background: '#000' }}>
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-16 items-center">

        {/* Left */}
        <div className="space-y-8 animate-fade-up">
          <div>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center">
                <Zap className="w-5 h-5 text-black" />
              </div>
              <span className="text-xl font-bold text-white">SmartJob <span className="text-[#6B6B6B] font-medium">AI</span></span>
            </div>
            <h1 className="text-5xl font-extrabold text-white tracking-tight leading-tight">
              Your AI Career<br /><span className="text-[#6B6B6B]">Command Center</span>
            </h1>
            <p className="text-[#6B6B6B] mt-4 text-lg leading-relaxed">
              Search smarter, track applications, and get AI-powered career coaching — all in one platform.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl p-4 space-y-2" style={{ background: '#111', border: '1px solid #2A2A2A' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#1E1E1E', border: '1px solid #2A2A2A' }}>
                  <Icon className="w-4 h-4 text-[#BFBFBF]" />
                </div>
                <p className="text-xs font-bold text-white">{title}</p>
                <p className="text-[11px] text-[#6B6B6B] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right */}
        <div className="rounded-3xl p-8 space-y-6 animate-fade-up" style={{ background: '#111', border: '1px solid #2A2A2A', animationDelay: '100ms' }}>
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">Get started free</h2>
            <p className="text-sm text-[#6B6B6B]">Sign in with your Google account to continue</p>
          </div>

          <button
            onClick={login}
            className="w-full flex items-center justify-center gap-3 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-200 group"
            style={{ background: '#fff', color: '#000' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#E8E8E8'; e.currentTarget.style.boxShadow = '0 0 32px rgba(255,255,255,.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.boxShadow = 'none'; }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>

          <div className="relative flex items-center gap-3">
            <div className="flex-1 h-px" style={{ background: '#2A2A2A' }} />
            <span className="text-xs text-[#444]">No password needed</span>
            <div className="flex-1 h-px" style={{ background: '#2A2A2A' }} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[['✓','Free forever'],['✓','No credit card'],['⚡','AI-powered'],['🎯','Real listings']].map(([icon,label]) => (
              <div key={label} className="flex items-center gap-2 text-xs text-[#6B6B6B]">
                <span>{icon}</span>{label}
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#444] text-center">By signing in you agree to our Terms of Service.</p>
        </div>
      </div>
    </div>
  );
}
