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
      <div className="min-h-screen flex items-center justify-center text-sm" style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-4 h-4 rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand)] animate-spin" />
          <span>Loading workspace...</span>
        </div>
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
          <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center" style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
            <span className="text-5xl font-bold font-mono" style={{ color: 'var(--brand)' }}>404</span>
            <h1 className="text-lg font-semibold">Page not found</h1>
            <p className="text-sm max-w-sm" style={{ color: 'var(--text-secondary)' }}>
              The page you are looking for doesn't exist or may have moved.
            </p>
            <a href="/" className="mt-2 px-4 py-2 rounded-md text-sm np-btn-primary">
              Back to Home
            </a>
          </div>
        }
      />
    </Routes>
  );
}
