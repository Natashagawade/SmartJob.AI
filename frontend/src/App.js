import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SearchPage from './pages/SearchPage';
import TrackerPage from './pages/TrackerPage';
import AssistantPage from './pages/AssistantPage';
import SettingsPage from './pages/SettingsPage';
import ResumePage from './pages/ResumePage';
import SavedJobsPage from './pages/SavedJobsPage';
import ProgressTrackerPage from './pages/ProgressTrackerPage';
import ATSCheckerPage from './pages/ATSCheckerPage';
import { Zap } from 'lucide-react';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-0)' }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center animate-pulse"
          style={{ background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
          <Zap className="w-5 h-5" style={{ color: 'var(--text)' }} />
        </div>
        <p className="text-sm" style={{ color: 'var(--text-3)' }}>Loading…</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppShell({ children }) {
  const { user } = useAuth();
  const { darkMode } = useApp();
  return (
    <div className="min-h-screen transition-colors duration-300"
      style={{ background: 'var(--bg-0)', color: 'var(--text)' }}>
      <Navbar />
      <div className="flex">
        {user && <Sidebar />}
        <main className={`flex-1 min-w-0 ${user ? 'lg:ml-[68px]' : ''}`}>
          {children}
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/search"    element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
      <Route path="/tracker"   element={<ProtectedRoute><TrackerPage /></ProtectedRoute>} />
      <Route path="/assistant" element={<ProtectedRoute><AssistantPage /></ProtectedRoute>} />
      <Route path="/resume"    element={<ProtectedRoute><ResumePage /></ProtectedRoute>} />
      <Route path="/saved"     element={<ProtectedRoute><SavedJobsPage /></ProtectedRoute>} />
      <Route path="/settings"        element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      <Route path="/progress-tracker" element={<ProtectedRoute><ProgressTrackerPage /></ProtectedRoute>} />
      <Route path="/ats-checker"      element={<ProtectedRoute><ATSCheckerPage /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function ThemedToaster() {
  const { darkMode } = useApp();
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: darkMode
          ? { background: '#161616', color: '#fff', border: '1px solid #2A2A2A', borderRadius: '12px', fontSize: '13px' }
          : { background: '#ffffff', color: '#0D0F14', border: '1px solid #E2E5EC', borderRadius: '12px', fontSize: '13px' },
        duration: 3500,
      }}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <AppShell>
            <AppRoutes />
          </AppShell>
          <ThemedToaster />
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
