import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useTimerStore } from '../../store/timerStore';
import {
  Flame,
  Sun,
  Moon,
  Clock,
  Bell,
  LogOut,
  Settings,
  Shield,
  Menu,
  X,
  Play,
  Square,
  ChevronDown,
} from 'lucide-react';

interface NavbarProps {
  onToggleSidebar?: () => void;
}

const NAV_LINKS = [
  { label: 'Dashboard', to: '/dashboard', auth: true },
  { label: 'Problems', to: '/practice', auth: false },
  { label: 'Learn', to: '/learn', auth: false },
  { label: 'Revision', to: '/revision', auth: true },
  { label: 'Notes', to: '/notes', auth: true },
  { label: 'Platforms', to: '/platforms', auth: true },
  { label: 'KNest', to: '/knest', auth: false },
];

export const Navbar: React.FC<NavbarProps> = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const { isActive: isTimerActive, seconds, startTimer, stopTimer } = useTimerStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.fetchWithAuth<any>('/dashboard/summary'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.fetchWithAuth<any[]>('/notifications'),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const readAllMutation = useMutation({
    mutationFn: () => api.fetchWithAuth('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = (notifications || []).filter((n: any) => !n.readAt).length;
  const currentStreak = summary?.streak?.current ?? 0;

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleLogout = async () => {
    setIsUserMenuOpen(false);
    await logout();
    navigate('/');
  };

  const visibleLinks = NAV_LINKS.filter((link) => !link.auth || isAuthenticated);

  return (
    <header
      className="sticky top-0 z-40 w-full border-b"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-main)',
      }}
    >
      <div className="max-w-[1440px] mx-auto flex h-14 items-center justify-between px-4 sm:px-6 gap-4">
        {/* Left: Brand + Horizontal Navigation (LeetCode / GfG style) */}
        <div className="flex items-center gap-6 min-w-0 h-full">
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2 shrink-0">
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center font-mono font-bold text-sm"
              style={{
                backgroundColor: 'var(--brand)',
                color: isDark ? '#0b140d' : '#ffffff',
              }}
            >
              ∅*
            </div>
            <span
              className="font-bold text-[15px] tracking-tight hidden sm:inline"
              style={{ color: 'var(--text-primary)' }}
            >
              NullPointer
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 h-full">
            {visibleLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className="relative h-full px-3 flex items-center text-[13.5px] font-medium transition-colors"
                style={({ isActive }) => ({
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                })}
              >
                {({ isActive }) => (
                  <>
                    <span className={isActive ? 'font-semibold' : 'hover:opacity-80'}>
                      {link.label}
                    </span>
                    {isActive && (
                      <span
                        className="absolute bottom-0 left-2 right-2 h-[2px] rounded-t"
                        style={{ backgroundColor: 'var(--brand)' }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Compact Study Timer toggle */}
          {isAuthenticated && (
            <button
              onClick={() => (isTimerActive ? stopTimer() : startTimer(undefined, 'Focus Session'))}
              title={isTimerActive ? 'Click to stop & log session' : 'Start focus timer'}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-mono transition-colors"
              style={{
                backgroundColor: isTimerActive ? 'var(--brand-soft)' : 'var(--bg-elevated)',
                borderColor: isTimerActive ? 'var(--brand)' : 'var(--border-main)',
                color: isTimerActive ? 'var(--brand-text)' : 'var(--text-secondary)',
              }}
            >
              {isTimerActive ? (
                <Square className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <Clock className="w-3.5 h-3.5" />
              <span className="font-semibold">{formatTimer(seconds)}</span>
            </button>
          )}

          {/* Streak Counter (LeetCode amber flame) */}
          {isAuthenticated && (
            <Link
              to="/dashboard"
              title={`${currentStreak}-day active streak`}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold font-mono transition-colors"
              style={{
                backgroundColor: currentStreak > 0 ? 'var(--accent-amber-soft)' : 'var(--bg-elevated)',
                color: currentStreak > 0 ? 'var(--accent-amber)' : 'var(--text-muted)',
              }}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{currentStreak}</span>
            </Link>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-md transition-colors hover:opacity-80"
            style={{ color: 'var(--text-secondary)', backgroundColor: 'transparent' }}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications Dropdown */}
          {isAuthenticated && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => {
                  setIsNotifOpen((prev) => !prev);
                  setIsUserMenuOpen(false);
                }}
                className="relative p-2 rounded-md transition-colors hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                    style={{ backgroundColor: 'var(--hard)' }}
                  />
                )}
              </button>

              {isNotifOpen && (
                <div
                  className="absolute right-0 mt-2 w-80 rounded-lg border shadow-xl z-50 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-main)',
                  }}
                >
                  <div
                    className="flex items-center justify-between px-4 py-2.5 border-b text-xs"
                    style={{ borderColor: 'var(--border-main)' }}
                  >
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Notifications ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => readAllMutation.mutate()}
                        className="font-medium hover:underline"
                        style={{ color: 'var(--accent-blue)' }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-main)' }}>
                    {(notifications || []).length === 0 ? (
                      <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                        No notifications yet.
                      </div>
                    ) : (
                      (notifications || []).slice(0, 10).map((n: any) => (
                        <div
                          key={n.id}
                          className="p-3.5 space-y-1 text-xs"
                          style={{
                            backgroundColor: n.readAt ? 'transparent' : 'var(--brand-soft)',
                            borderColor: 'var(--border-main)',
                          }}
                        >
                          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {n.type.replace(/_/g, ' ')}
                          </div>
                          {n.payload?.reason && (
                            <div style={{ color: 'var(--text-secondary)' }}>{n.payload.reason}</div>
                          )}
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Menu or Auth Buttons */}
          {isAuthenticated && user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => {
                  setIsUserMenuOpen((prev) => !prev);
                  setIsNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-md border transition-colors"
                style={{
                  borderColor: 'var(--border-main)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <img
                  src={user.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`}
                  alt={user.username}
                  className="w-6 h-6 rounded-sm object-cover"
                />
                <span
                  className="hidden sm:inline text-xs font-medium max-w-[100px] truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {user.username}
                </span>
                <ChevronDown className="w-3.5 h-3.5 hidden sm:inline" style={{ color: 'var(--text-muted)' }} />
              </button>

              {isUserMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-lg border shadow-xl py-1.5 z-50 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-main)',
                  }}
                >
                  <div className="px-4 py-2.5 border-b mb-1" style={{ borderColor: 'var(--border-main)' }}>
                    <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {user.username}
                    </p>
                    <p className="truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {user.email}
                    </p>
                    <span
                      className="inline-block mt-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold font-mono"
                      style={{
                        backgroundColor: 'var(--brand-soft)',
                        color: 'var(--brand-text)',
                      }}
                    >
                      {user.role}
                    </span>
                  </div>

                  <Link
                    to="/settings"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 transition-colors hover:bg-[var(--bg-elevated)]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Settings className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                    <span>Settings &amp; Reminders</span>
                  </Link>

                  {(user.role === 'ADMIN' || user.role === 'MODERATOR') && (
                    <Link
                      to="/admin"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 transition-colors hover:bg-[var(--bg-elevated)]"
                      style={{ color: 'var(--accent-amber)' }}
                    >
                      <Shield className="w-4 h-4" />
                      <span>Admin Console</span>
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-left transition-colors hover:bg-[var(--bg-elevated)]"
                    style={{ color: 'var(--hard)' }}
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-md text-xs font-medium np-btn-secondary"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-md text-xs np-btn-primary"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-md"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden border-t px-4 py-3 space-y-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-main)',
          }}
        >
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--brand-soft)' : 'transparent',
                color: isActive ? 'var(--brand-text)' : 'var(--text-secondary)',
              })}
            >
              {link.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <button
              onClick={() => (isTimerActive ? stopTimer() : startTimer(undefined, 'Focus Session'))}
              className="w-full mt-2 flex items-center justify-between px-3 py-2 rounded-md text-xs font-mono border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-main)',
                color: isTimerActive ? 'var(--brand-text)' : 'var(--text-primary)',
              }}
            >
              <span>{isTimerActive ? 'Stop Focus Session' : 'Start Focus Session'}</span>
              <span className="font-semibold">{formatTimer(seconds)}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
