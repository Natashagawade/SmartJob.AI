import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { Zap, Bell, LogOut, User, Settings, ChevronDown, Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const { user, dbUser, logout } = useAuth();
  const { darkMode, setDarkMode } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const close = e => { if (!profileRef.current?.contains(e.target)) setProfileOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const name = dbUser?.displayName || user?.displayName || 'User';
  const photo = dbUser?.photoURL || user?.photoURL;

  const navBg = darkMode
    ? (scrolled ? 'rgba(0,0,0,.95)' : 'rgba(0,0,0,.75)')
    : (scrolled ? 'rgba(255,255,255,.98)' : 'rgba(255,255,255,.88)');
  const borderCol = darkMode
    ? (scrolled ? '#2A2A2A' : 'transparent')
    : (scrolled ? '#E2E5EC' : 'transparent');

  return (
    <nav className="sticky top-0 z-50 h-14 flex items-center px-4 gap-4 transition-all duration-300"
      style={{
        background: navBg,
        backdropFilter: `blur(${scrolled ? 20 : 8}px)`,
        borderBottom: `1px solid ${borderCol}`,
      }}>
      <Link to="/" className="flex items-center gap-2 font-bold text-base shrink-0">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{ background: 'var(--text)' }}>
          <Zap className="w-4 h-4" style={{ color: 'var(--bg-0)' }} />
        </div>
        <span style={{ color: 'var(--text)' }}>SmartJob <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>AI</span></span>
      </Link>

      <div className="flex-1" />

      {/* Theme toggle */}
      <button
        onClick={() => setDarkMode(!darkMode)}
        title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200"
        style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', color: 'var(--text-2)' }}
      >
        {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {user ? (
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/alerts')}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
            style={{ color: 'var(--text-3)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-3)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <Bell className="w-4 h-4" />
          </button>

          <div className="relative" ref={profileRef}>
            <button onClick={() => setProfileOpen(o => !o)}
              className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl transition-all"
              style={{ color: 'var(--text)' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <img
                src={photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=222&color=fff&size=56`}
                alt=""
                className="w-7 h-7 rounded-full"
                style={{ border: `1px solid var(--border)` }}
              />
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${profileOpen ? 'rotate-180' : ''}`}
                style={{ color: 'var(--text-3)' }} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl shadow-2xl z-50 animate-fade-up overflow-hidden"
                style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
                <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>{name}</p>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-3)' }}>{dbUser?.email}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  {[
                    { label: 'Profile', icon: User, to: '/dashboard' },
                    { label: 'Settings', icon: Settings, to: '/settings' },
                  ].map(({ label, icon: Icon, to }) => (
                    <button key={to}
                      onClick={() => { navigate(to); setProfileOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all"
                      style={{ color: 'var(--text-2)', background: 'transparent' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-3)'; e.currentTarget.style.color = 'var(--text)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-2)'; }}>
                      <Icon className="w-4 h-4" />{label}
                    </button>
                  ))}
                  <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0' }} />
                  <button onClick={logout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all">
                    <LogOut className="w-4 h-4" />Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <Link to="/login" className="btn btn-primary py-2 px-4 text-sm">Sign In</Link>
      )}
    </nav>
  );
}
