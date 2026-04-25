import React, { useState, useEffect } from 'react';
import { getSettings, updateSettings,
         getAIKeys, testOpenAIKey, testGeminiKey, saveAIKeys,
         deleteOpenAIKey, deleteGeminiKey } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import ResumeUpload from '../components/ui/ResumeUpload';
import {
  Settings, Bell, Briefcase, FileText,
  Plus, X, Eye, EyeOff, CheckCircle, AlertCircle,
  Loader2, Trash2, Zap, Sparkles, Bot
} from 'lucide-react';
import toast from 'react-hot-toast';

const AI_MODELS = [
  {
    id: 'platform',
    name: 'SmartJob AI (Platform)',
    description: 'Default — uses our shared AI quota',
    icon: Zap,
    color: '#a78bfa',
    gradient: 'linear-gradient(135deg,#4c1d95,#1e1b4b)',
    note: 'No key required',
  },
  {
    id: 'openai',
    name: 'My ChatGPT Account',
    description: 'Connect your OpenAI API key for unlimited usage',
    icon: Bot,
    color: '#4ade80',
    gradient: 'linear-gradient(135deg,#14532d,#052e16)',
    note: 'GPT-4o-mini / GPT-3.5',
    keyLabel: 'OpenAI API Key',
    keyPrefix: 'sk-',
    keyHelp: 'Get yours at platform.openai.com/api-keys',
    keyLink: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'gemini',
    name: 'My Gemini Account',
    description: 'Connect your Google Gemini API key',
    icon: Sparkles,
    color: '#60a5fa',
    gradient: 'linear-gradient(135deg,#1e3a5f,#0c1a2e)',
    note: 'Gemini 1.5 Flash',
    keyLabel: 'Gemini API Key',
    keyPrefix: 'AI',
    keyHelp: 'Get yours at aistudio.google.com/app/apikey',
    keyLink: 'https://aistudio.google.com/app/apikey',
  },
];

function SectionCard({ icon: Icon, title, children, accent }) {
  return (
    <div className="rounded-2xl p-6" style={{ background: 'var(--bg-1)', border: `1px solid ${accent || 'var(--border)'}` }}>
      <div className="flex items-center gap-2 mb-5">
        <Icon className="w-4 h-4" style={{ color: accent || 'var(--text-2)' }} />
        <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Toggle({ label, sub, checked, onChange, accentOn }) {
  const onColor  = accentOn || 'var(--text)';
  const offColor = 'var(--bg-3)';
  const knobOn   = 'var(--bg-0)';
  const knobOff  = 'var(--text-3)';
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0" style={{ borderColor: 'var(--bg-3)' }}>
      <div>
        <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{label}</p>
        {sub && <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{sub}</p>}
      </div>
      <button onClick={() => onChange(!checked)} className="transition-all w-11 h-6 rounded-full flex items-center px-0.5 shrink-0"
        style={{ background: checked ? onColor : offColor }}>
        <div className="w-5 h-5 rounded-full transition-all duration-200"
          style={{ background: checked ? knobOn : knobOff, transform: checked ? 'translateX(20px)' : 'translateX(0)' }} />
      </button>
    </div>
  );
}

function TagInput({ values, onChange, placeholder }) {
  const [val, setVal] = useState('');
  const add = () => { const v = val.trim(); if (v && !values.includes(v)) { onChange([...values, v]); setVal(''); } };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input value={val} onChange={e => setVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder={placeholder} className="input flex-1 text-sm py-2" />
        <button onClick={add} className="btn btn-ghost py-2 px-3"><Plus className="w-4 h-4" /></button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map(v => (
            <span key={v} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs"
              style={{ background: '#1E1E1E', border: '1px solid #2A2A2A', color: '#BFBFBF' }}>
              {v}
              <button onClick={() => onChange(values.filter(x => x !== v))} className="text-[#444] hover:text-white ml-0.5">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── AI Key Card ─────────────────────────────────────────────────────
function AIKeyCard({ model, aiState, setAiState }) {
  const { id, name, description, icon: Icon, color, gradient, note, keyLabel, keyHelp, keyLink } = model;
  const [inputKey, setInputKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // null | { valid, error, quotaExhausted }
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const isConnected = id === 'openai' ? aiState.openaiConnected : id === 'gemini' ? aiState.geminiConnected : true;
  const maskedKey   = id === 'openai' ? aiState.openaiKeyMasked : id === 'gemini' ? aiState.geminiKeyMasked : '';
  const isActive    = aiState.activeModel === id;

  const handleTest = async () => {
    if (!inputKey.trim()) return toast.error('Enter an API key first');
    setTesting(true);
    setTestResult(null);
    try {
      const testFn = id === 'openai' ? testOpenAIKey : testGeminiKey;
      const r = await testFn(inputKey.trim());
      setTestResult(r.data);
      if (r.data.valid || r.data.quotaExhausted) {
        toast.success(r.data.quotaExhausted ? 'Key is valid! (no credits remaining)' : 'Key verified successfully!');
      } else {
        toast.error(r.data.error || 'Invalid key');
      }
    } catch (e) {
      setTestResult({ valid: false, error: e.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!inputKey.trim()) return;
    setSaving(true);
    try {
      const payload = id === 'openai'
        ? { openaiKey: inputKey.trim(), activeModel: 'openai' }
        : { geminiKey: inputKey.trim(), activeModel: 'gemini' };
      const r = await saveAIKeys(payload);
      setAiState(r.data);
      setInputKey('');
      setTestResult(null);
      toast.success(`${name} connected!`);
    } catch { toast.error('Failed to save key'); }
    finally { setSaving(false); }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      if (id === 'openai') await deleteOpenAIKey();
      else await deleteGeminiKey();
      const r = await getAIKeys();
      setAiState(r.data);
      toast.success('Key removed');
    } catch { toast.error('Failed to remove'); }
    finally { setRemoving(false); }
  };

  const handleSetActive = async () => {
    if (!isConnected && id !== 'platform') {
      toast.error('Connect your key first');
      return;
    }
    try {
      await saveAIKeys({ activeModel: id });
      setAiState(prev => ({ ...prev, activeModel: id }));
      toast.success(`Switched to ${name}`);
    } catch { toast.error('Failed to switch'); }
  };

  return (
    <div className="rounded-xl p-4 transition-all"
      style={{
        background: isActive ? 'rgba(255,255,255,.03)' : '#0D0D0D',
        border: isActive ? `1px solid ${color}40` : '1px solid #1A1A1A',
      }}>
      {/* Header row */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: gradient, border: `1px solid ${color}30` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-white">{name}</p>
            {isActive && (
              <span className="text-[9px] font-bold tracking-widest px-2 py-0.5 rounded-full uppercase"
                style={{ background: `${color}20`, color, border: `1px solid ${color}30` }}>
                Active
              </span>
            )}
            {isConnected && id !== 'platform' && (
              <span className="text-[9px] font-bold tracking-widest px-2 py-0.5 rounded-full uppercase"
                style={{ background: 'rgba(74,222,128,.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,.2)' }}>
                Connected
              </span>
            )}
          </div>
          <p className="text-xs text-[#555] mt-0.5">{description}</p>
          <p className="text-[10px] text-[#333] mt-0.5">{note}</p>
        </div>
        {/* Use / Active button */}
        <button onClick={handleSetActive}
          className="shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
          style={isActive
            ? { background: `${color}20`, color, border: `1px solid ${color}30`, cursor: 'default' }
            : { background: '#1A1A1A', color: '#666', border: '1px solid #222' }}
          disabled={isActive}
          onMouseEnter={e => !isActive && (e.currentTarget.style.color = '#BFBFBF')}
          onMouseLeave={e => !isActive && (e.currentTarget.style.color = '#666')}>
          {isActive ? 'In Use' : 'Use This'}
        </button>
      </div>

      {/* Connected state */}
      {isConnected && id !== 'platform' && (
        <div className="flex items-center justify-between mt-2 px-3 py-2 rounded-lg"
          style={{ background: '#111', border: '1px solid #1A1A1A' }}>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-3.5 h-3.5 text-[#4ade80]" />
            <code className="text-[11px] text-[#6B6B6B]">{maskedKey}</code>
          </div>
          <button onClick={handleRemove} disabled={removing}
            className="flex items-center gap-1 text-[11px] text-[#444] hover:text-[#f87171] transition-colors">
            {removing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            Remove
          </button>
        </div>
      )}

      {/* Input (for non-platform models that aren't connected yet) */}
      {id !== 'platform' && !isConnected && (
        <div className="mt-3 space-y-2">
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={inputKey}
              onChange={e => { setInputKey(e.target.value); setTestResult(null); }}
              placeholder={`Paste your ${keyLabel}…`}
              className="input text-sm py-2.5 pr-20 font-mono"
              style={{ fontSize: 13 }}
            />
            <button type="button" onClick={() => setShowKey(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#444] hover:text-[#BFBFBF] transition-colors">
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Test result banner */}
          {testResult && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
              style={{
                background: testResult.valid || testResult.quotaExhausted ? 'rgba(74,222,128,.08)' : 'rgba(248,113,113,.08)',
                border: `1px solid ${testResult.valid || testResult.quotaExhausted ? 'rgba(74,222,128,.2)' : 'rgba(248,113,113,.2)'}`,
                color: testResult.valid || testResult.quotaExhausted ? '#4ade80' : '#f87171',
              }}>
              {testResult.valid || testResult.quotaExhausted
                ? <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              <span>
                {testResult.quotaExhausted
                  ? 'Key valid — no credits remaining (top up at platform.openai.com/billing)'
                  : testResult.valid ? `Key verified ✓`
                  : testResult.error || 'Invalid key'}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <button onClick={handleTest} disabled={testing || !inputKey.trim()}
              className="btn btn-ghost text-xs py-2 flex-1 gap-1.5"
              style={!inputKey.trim() ? { opacity: 0.4 } : {}}>
              {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
              {testing ? 'Testing…' : 'Verify Key'}
            </button>
            <button onClick={handleSave} disabled={saving || !inputKey.trim()}
              className="btn btn-primary text-xs py-2 flex-1 gap-1.5"
              style={!inputKey.trim() ? { opacity: 0.4 } : {}}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              {saving ? 'Connecting…' : 'Connect & Use'}
            </button>
          </div>

          <a href={keyLink} target="_blank" rel="noopener noreferrer"
            className="block text-center text-[11px] text-[#333] hover:text-[#6B6B6B] transition-colors mt-1">
            {keyHelp} ↗
          </a>
        </div>
      )}

      {/* Re-enter key if already connected */}
      {id !== 'platform' && isConnected && (
        <details className="mt-2">
          <summary className="text-[11px] text-[#333] hover:text-[#555] cursor-pointer transition-colors">
            Update key
          </summary>
          <div className="mt-2 space-y-2">
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={e => { setInputKey(e.target.value); setTestResult(null); }}
                placeholder="Paste new key…"
                className="input text-sm py-2 pr-10 font-mono"
              />
              <button type="button" onClick={() => setShowKey(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#444] hover:text-[#BFBFBF]">
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex gap-2">
              <button onClick={handleTest} disabled={testing || !inputKey.trim()} className="btn btn-ghost text-xs py-2 flex-1">
                {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify'}
              </button>
              <button onClick={handleSave} disabled={saving || !inputKey.trim()} className="btn btn-primary text-xs py-2 flex-1">
                {saving ? 'Saving…' : 'Update'}
              </button>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}

// ── Main Settings Page ──────────────────────────────────────────────
export default function SettingsPage() {
  const { dbUser, refreshUser } = useAuth();
  const { darkMode, setDarkMode } = useApp();
  const [prefs, setPrefs] = useState({ notifications: true, roles: [], locations: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiState, setAiState] = useState({
    openaiConnected: false, geminiConnected: false,
    openaiKeyMasked: '', geminiKeyMasked: '',
    activeModel: 'platform',
  });

  useEffect(() => {
    Promise.all([
      getSettings().catch(() => ({ data: {} })),
      getAIKeys().catch(() => ({ data: {} })),
    ]).then(([s, k]) => {
      if (s.data) setPrefs(p => ({ ...p, ...s.data, notifications: s.data.notifications ?? true }));
      if (k.data) setAiState(k.data);
    }).finally(() => setLoading(false));
  }, []);

  const upd = (key, val) => setPrefs(p => ({ ...p, [key]: val }));

  const save = async () => {
    setSaving(true);
    try { await updateSettings(prefs); toast.success('Settings saved'); await refreshUser(); }
    catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-0)' }}>
      <div className="animate-pulse flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-xl" style={{ background: 'var(--bg-2)' }} />
        <div className="h-3 w-24 rounded" style={{ background: 'var(--bg-2)' }} />
      </div>
    </div>
  );

  const activeModelInfo = AI_MODELS.find(m => m.id === aiState.activeModel) || AI_MODELS[0];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-0)' }}>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between animate-fade-up">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Settings className="w-5 h-5" style={{ color: 'var(--text-2)' }} />
              <h1 className="text-2xl font-extrabold" style={{ color: 'var(--text)' }}>Settings</h1>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-3)' }}>Manage your preferences and AI integrations</p>
          </div>
          <button onClick={save} disabled={saving} className="btn btn-primary gap-2 text-sm">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>

        {/* Profile */}
        <SectionCard icon={Settings} title="Profile">
          <div className="flex items-center gap-4">
            <img src={dbUser?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(dbUser?.displayName || 'U')}&background=222&color=fff`}
              alt="" className="w-12 h-12 rounded-xl" style={{ border: '1px solid var(--border)' }} />
            <div>
              <p className="font-semibold" style={{ color: 'var(--text)' }}>{dbUser?.displayName}</p>
              <p className="text-sm" style={{ color: 'var(--text-3)' }}>{dbUser?.email}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{(dbUser?.resumeKeywords || []).length} resume keywords extracted</p>
            </div>
          </div>
        </SectionCard>

        {/* AI Integrations ⭐ new section */}
        <div className="rounded-2xl p-6 animate-fade-up"
          style={{ background: 'var(--bg-1)', border: '1px solid rgba(167,139,250,.2)' }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#a78bfa]" />
              <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>AI Model Integrations</h2>
            </div>
            <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full"
              style={{ background: `${activeModelInfo.color}15`, color: activeModelInfo.color, border: `1px solid ${activeModelInfo.color}30` }}>
              <activeModelInfo.icon className="w-3 h-3" />
              {activeModelInfo.name.split(' (')[0]}
            </div>
          </div>

          <p className="text-xs mb-4 leading-relaxed" style={{ color: 'var(--text-3)' }}>
            Connect your own ChatGPT or Gemini account for unlimited AI responses.
            Your API keys are stored securely and never shared.
          </p>

          <div className="space-y-3">
            {AI_MODELS.map(model => (
              <AIKeyCard key={model.id} model={model} aiState={aiState} setAiState={setAiState} />
            ))}
          </div>
        </div>

        {/* Appearance & Notifications */}
        <SectionCard icon={Bell} title="Appearance & Notifications">
          <Toggle
            label="Dark Mode"
            sub="Switch between dark and light theme"
            checked={darkMode}
            onChange={v => setDarkMode(v)}
            accentOn="#6366f1"
          />
          <Toggle label="Email Notifications" sub="Receive job alert emails" checked={prefs.notifications} onChange={v => upd('notifications', v)} />
        </SectionCard>

        {/* Job Preferences */}
        <SectionCard icon={Briefcase} title="Job Preferences">
          <div className="space-y-5">
            <div>
              <p className="text-xs mb-2" style={{ color: 'var(--text-3)' }}>Preferred Roles</p>
              <TagInput values={prefs.roles || []} onChange={v => upd('roles', v)} placeholder="e.g. React Developer…" />
            </div>
            <div>
              <p className="text-xs mb-2" style={{ color: 'var(--text-3)' }}>Preferred Locations</p>
              <TagInput values={prefs.locations || []} onChange={v => upd('locations', v)} placeholder="e.g. Bangalore, Remote…" />
            </div>
          </div>
        </SectionCard>

        {/* Resume */}
        <SectionCard icon={FileText} title="Resume Analyzer">
          <p className="text-xs mb-4" style={{ color: 'var(--text-3)' }}>Upload your resume to enable AI-powered job matching. Keywords are extracted automatically.</p>
          <ResumeUpload onUpload={() => refreshUser()} />
        </SectionCard>

      </div>
    </div>
  );
}
