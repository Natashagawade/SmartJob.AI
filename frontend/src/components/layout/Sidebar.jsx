import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Search, KanbanSquare, Bot,
  Settings, FileText, Bookmark, BarChart3, ScanText
} from 'lucide-react';
import { getSaved } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const BASE_NAV = [
  { to: '/dashboard',       icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/search',          icon: Search,          label: 'Job Search' },
  { to: '/saved',           icon: Bookmark,        label: 'Saved Jobs', badge: 'savedCount' },
  { to: '/resume',          icon: FileText,        label: 'Resume' },
  { to: '/tracker',         icon: KanbanSquare,    label: 'Tracker' },
  { to: '/assistant',       icon: Bot,             label: 'AI Assistant' },
  { to: '/progress-tracker',icon: BarChart3,       label: 'Progress Tracker' },
  { to: '/ats-checker',     icon: ScanText,        label: 'ATS Checker' },
];

export default function Sidebar() {
  const [expanded, setExpanded] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    getSaved().then(r => setSavedCount((r.data || []).length)).catch(() => {});
  }, [user]);

  const badges = { savedCount };

  return (
    <aside
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className="hidden lg:flex flex-col fixed left-0 top-14 h-[calc(100vh-56px)] z-40 transition-all duration-300"
      style={{
        width: expanded ? 224 : 68,
        background: 'var(--bg-1)',
        borderRight: '1px solid var(--border)',
        overflow: 'hidden',
      }}
    >
      <nav className="flex-1 p-2 space-y-0.5 pt-4 overflow-hidden">
        {BASE_NAV.map(({ to, icon: Icon, label, badge }) => {
          const count = badge ? badges[badge] : 0;
          return (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
            >
              <div className="relative shrink-0">
                <Icon className="w-4 h-4" />
                {badge && count > 0 && !expanded && (
                  <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold"
                    style={{ background: '#60a5fa', color: '#000' }}>
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </div>
              <span
                className="flex-1 flex items-center justify-between"
                style={{
                  opacity: expanded ? 1 : 0,
                  maxWidth: expanded ? 160 : 0,
                  transition: 'all .25s',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                }}>
                {label}
                {badge && count > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                    style={{ background: 'rgba(96,165,250,.15)', color: '#60a5fa' }}>
                    {count}
                  </span>
                )}
              </span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-2 pb-4" style={{ borderTop: '1px solid var(--border)' }}>
        <NavLink to="/settings" className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
          <Settings className="w-4 h-4 shrink-0" />
          <span style={{ opacity: expanded ? 1 : 0, maxWidth: expanded ? 160 : 0, transition: 'all .25s', overflow: 'hidden', whiteSpace: 'nowrap' }}>
            Settings
          </span>
        </NavLink>
        {expanded && (
          <div className="mt-3 px-3 text-[9px] font-bold tracking-widest uppercase" style={{ color: 'var(--border)' }}>
            SmartJob AI v2
          </div>
        )}
      </div>
    </aside>
  );
}
