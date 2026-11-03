import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useTimerStore } from '../../store/timerStore';
import {
  Flame,
  CheckCircle,
  Sun,
  Moon,
  Clock,
  Bell,
  User as UserIcon,
  LogOut,
  Settings,
  Shield,
  Menu,
  X,
} from 'lucide-react';

interface NavbarProps {
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const { isActive: isTimerActive, seconds } = useTimerStore();
  const navigate = useNavigate();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Brand & Sidebar Toggle */}
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              onClick={onToggleSidebar}
              className="md:hidden p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/50"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-500/40 flex items-center justify-center font-mono font-bold text-cyan-400 text-lg group-hover:scale-105 transition-transform">
              ∅*
            </div>
            <div>
              <span className="font-mono font-bold text-lg tracking-tight text-slate-100 group-hover:text-cyan-400 transition-colors">
                Null Pointer
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-400 border border-cyan-800/50">
                v1.0
              </span>
            </div>
          </Link>
        </div>

        {/* Center / Stat Lines (Deck inspired) */}
        {isAuthenticated && (
          <div className="hidden lg:flex items-center gap-6 font-mono text-xs">
            <div className="flex items-center gap-2 text-slate-400 bg-slate-900/60 px-3 py-1 rounded-full border border-slate-800">
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500/20" />
              <span>&gt; streak: <strong className="text-amber-400">active</strong></span>
            </div>
            <div className="flex items-center gap-2 text-slate-400 bg-slate-900/60 px-3 py-1 rounded-full border border-slate-800">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>&gt; mode: <strong className="text-emerald-400">interactive</strong></span>
            </div>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Study Timer Quick Indicator */}
          {isAuthenticated && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
              <Clock className={`w-3.5 h-3.5 ${isTimerActive ? 'text-cyan-400 animate-spin' : 'text-slate-500'}`} />
              <span className={isTimerActive ? 'text-cyan-400 font-semibold' : 'text-slate-400'}>
                {formatTimer(seconds)}
              </span>
            </div>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/50 transition-colors"
            title="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Auth State */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800/50 transition-colors"
              >
                <img
                  src={user.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`}
                  alt={user.username}
                  className="w-7 h-7 rounded-full border border-cyan-500/30"
                />
                <span className="hidden md:inline font-mono text-xs text-slate-300 font-medium">
                  {user.username}
                </span>
              </button>

              {/* User Dropdown */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-slate-900/95 border border-slate-800 shadow-2xl py-2 z-50 text-xs font-mono">
                  <div className="px-4 py-2 border-b border-slate-800">
                    <p className="font-bold text-slate-100 truncate">{user.username}</p>
                    <p className="text-slate-400 text-[11px] truncate">{user.email}</p>
                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] bg-cyan-950 text-cyan-300 border border-cyan-800">
                      {user.role}
                    </span>
                  </div>

                  <Link
                    to="/settings"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-slate-300 hover:bg-slate-800/60 hover:text-cyan-400"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings &amp; Reminders</span>
                  </Link>

                  {(user.role === 'ADMIN' || user.role === 'MODERATOR') && (
                    <Link
                      to="/admin"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-amber-400 hover:bg-slate-800/60"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Admin Console</span>
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-400 hover:bg-slate-800/60 text-left"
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
                className="px-3 py-1.5 text-xs font-mono font-medium text-slate-300 hover:text-cyan-400 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 text-xs font-mono font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 transition-all hover:scale-105"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

