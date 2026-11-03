import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useTimerStore } from '../../store/timerStore';
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  RefreshCw,
  FileText,
  GitPullRequest,
  Share2,
  Settings,
  Shield,
  Play,
  Square,
  Clock,
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user } = useAuthStore();
  const { isActive, seconds, startTimer, stopTimer, topicTitle } = useTimerStore();

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Learn Tracks', to: '/learn', icon: BookOpen },
    { label: 'Practice (DSA)', to: '/practice', icon: Code2 },
    { label: 'Spaced Revise', to: '/revision', icon: RefreshCw },
    { label: 'Personal Notes', to: '/notes', icon: FileText },
    { label: 'Platforms Sync', to: '/platforms', icon: GitPullRequest },
    { label: 'KNest Materials', to: '/knest', icon: Share2 },
    { label: 'Settings', to: '/settings', icon: Settings },
  ];

  if (user?.role === 'ADMIN' || user?.role === 'MODERATOR') {
    navItems.push({ label: 'Admin Console', to: '/admin', icon: Shield });
  }

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 w-64 border-r border-slate-800/80 bg-[#090d16] flex flex-col justify-between pt-16 transition-transform duration-200 md:static md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Navigation Links */}
      <div className="p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
          Modules
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl font-mono text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Global Study Timer Widget */}
      <div className="p-3 border-t border-slate-800/80">
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-mono font-medium text-slate-300">
              <Clock className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`} />
              <span>Study Session</span>
            </div>
            <span className="font-mono text-xs font-bold text-cyan-400">
              {formatTime(seconds)}
            </span>
          </div>

          {topicTitle && (
            <p className="text-[11px] font-mono text-slate-400 truncate mb-2">
              &gt; {topicTitle}
            </p>
          )}

          <div className="flex items-center gap-2">
            {!isActive ? (
              <button
                onClick={() => startTimer(undefined, 'Focus Session')}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-mono text-xs font-semibold transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Focus</span>
              </button>
            ) : (
              <button
                onClick={stopTimer}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-mono text-xs font-semibold transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop &amp; Log</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

