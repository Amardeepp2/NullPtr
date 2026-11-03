import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { AppLayout } from '../components/layout/AppLayout';

import { LandingPage } from '../pages/LandingPage';
import { AuthPages } from '../pages/AuthPages';
import { DashboardPage } from '../pages/DashboardPage';
import { LearnPage } from '../pages/LearnPage';
import { PracticeListPage } from '../pages/PracticeListPage';
import { ProblemWorkspacePage } from '../pages/ProblemWorkspacePage';
import { RevisionPage } from '../pages/RevisionPage';
import { NotesPage } from '../pages/NotesPage';
import { PlatformsPage } from '../pages/PlatformsPage';
import { KnestPage } from '../pages/KnestPage';
import { SettingsPage } from '../pages/SettingsPage';
import { AdminPage } from '../pages/AdminPage';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080c14] text-cyan-400 font-mono flex items-center justify-center text-xs">
        &gt; Initializing security credentials...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Admin Route Guard
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return null;
  if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'MODERATOR')) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default function App() {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPages mode="login" />} />
      <Route path="/register" element={<AuthPages mode="register" />} />
      <Route path="/verify" element={<AuthPages mode="verify" />} />
      <Route path="/forgot" element={<AuthPages mode="forgot" />} />
      <Route path="/reset" element={<AuthPages mode="reset" />} />

      {/* Main Application Layout */}
      <Route element={<AppLayout />}>
        {/* Practice Problem Workspace */}
        <Route path="/practice/:slug" element={<ProblemWorkspacePage />} />

        {/* Protected Dashboard & Prep Modules */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/practice" element={<PracticeListPage />} />
        <Route
          path="/revision"
          element={
            <ProtectedRoute>
              <RevisionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notes"
          element={
            <ProtectedRoute>
              <NotesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/platforms"
          element={
            <ProtectedRoute>
              <PlatformsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/knest" element={<KnestPage />} />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Administrator Console */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />
      </Route>

      {/* 404 Fallback */}
      <Route
        path="*"
        element={
          <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col items-center justify-center font-mono space-y-4">
            <h1 className="text-6xl font-bold text-cyan-400">404</h1>
            <p className="text-sm text-slate-400">&gt; Memory address not found: 0x00000000 (∅*)</p>
            <a href="/" className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs">
              Return to Base
            </a>
          </div>
        }
      />
    </Routes>
  );
}
