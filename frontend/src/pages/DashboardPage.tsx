import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import {
  Flame,
  CheckCircle2,
  Clock,
  RefreshCw,
  GitPullRequest,
  TrendingUp,
  ArrowRight,
  Calendar,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const { data: summary, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.fetchWithAuth<any>('/dashboard/summary'),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-2xl bg-slate-900 border border-slate-800" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-900 border border-slate-800" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-900 border border-slate-800" />
      </div>
    );
  }

  const solved = summary?.solvedStats || { total: 0, inApp: 0, leetCode: 0, codeforces: 0, byDifficulty: { easy: 0, medium: 0, hard: 0 } };
  const streak = summary?.streak || { current: 0, longest: 0, isActiveToday: false };
  const revision = summary?.revision || { dueCount: 0 };
  const study = summary?.study || { totalMinutesToday: 0, totalMinutesWeek: 0 };
  const heatmap: Array<{ date: string; count: number }> = summary?.heatmap || [];
  const weeklyData: Array<{ day: string; date: string; minutes: number }> =
    summary?.weeklyActivity || [];

  // Map real activity dates -> count for the 365-day heatmap
  const heatmapMap = new Map<string, number>();
  for (const entry of heatmap) {
    heatmapMap.set(entry.date, entry.count);
  }

  const heatmapDays = Array.from({ length: 52 * 7 }).map((_, i) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - (52 * 7 - 1 - i));
    const dateStr = d.toISOString().split('T')[0];
    return { date: dateStr, count: heatmapMap.get(dateStr) || 0 };
  });

  return (
    <div className="space-y-8">
      {/* Deck-inspired Monospace Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-[#0c1424] border border-cyan-500/20 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 font-mono">
            <div className="text-xs text-cyan-400 font-semibold tracking-wider">
              &gt; SYSTEM_READY // SESSION_INITIALIZED
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Welcome back to your Cockpit
            </h1>
            <p className="text-xs text-slate-400">
              Track progress across in-app problems, LeetCode, Codeforces, and spaced revision.
            </p>
          </div>

          <div className="flex items-center gap-3 font-mono">
            <Link
              to="/practice"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-cyan-500/20 flex items-center gap-1.5"
            >
              <span>Solve Today</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Solved Card */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono">&gt; total_solved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-slate-100">
            {solved.total}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span>In-App: <strong className="text-cyan-400">{solved.inApp}</strong></span>
            <span>•</span>
            <span>LC: <strong className="text-amber-400">{solved.leetCode}</strong></span>
            <span>•</span>
            <span>CF: <strong className="text-blue-400">{solved.codeforces}</strong></span>
          </div>
        </div>

        {/* Streak Card */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono">&gt; active_streak</span>
            <Flame className="w-4 h-4 text-amber-500 fill-amber-500/20" />
          </div>
          <div className="text-3xl font-mono font-bold text-amber-400">
            {streak.current} <span className="text-sm font-normal text-slate-400">days</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Longest record: <strong className="text-slate-200">{streak.longest} days</strong>
          </div>
        </div>

        {/* Revision Due Card */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono">&gt; revision_queue</span>
            <RefreshCw className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-cyan-400">
            {revision.dueCount} <span className="text-sm font-normal text-slate-400">due</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {revision.dueCount > 0 ? (
              <Link to="/revision" className="text-cyan-400 hover:underline">
                Review queue now &rarr;
              </Link>
            ) : (
              <span className="text-emerald-400">All caught up for today!</span>
            )}
          </div>
        </div>

        {/* Study Time Card */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono">&gt; focus_time</span>
            <Clock className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-purple-400">
            {study.totalMinutesToday} <span className="text-sm font-normal text-slate-400">mins</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Weekly total: <strong className="text-slate-200">{study.totalMinutesWeek} mins</strong>
          </div>
        </div>
      </div>

      {/* Difficulty Breakdown & Study Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Difficulty Breakdown */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <h3 className="font-mono text-sm font-bold text-slate-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Problem Difficulty Split</span>
          </h3>

          <div className="space-y-3 font-mono text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-emerald-400 font-semibold">Easy</span>
                <span className="text-slate-300">{solved.byDifficulty.easy} solved</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${Math.min(100, (solved.byDifficulty.easy / (solved.total || 1)) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-amber-400 font-semibold">Medium</span>
                <span className="text-slate-300">{solved.byDifficulty.medium} solved</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${Math.min(100, (solved.byDifficulty.medium / (solved.total || 1)) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-rose-400 font-semibold">Hard</span>
                <span className="text-slate-300">{solved.byDifficulty.hard} solved</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{ width: `${Math.min(100, (solved.byDifficulty.hard / (solved.total || 1)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Study Hours Distribution (Recharts) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <h3 className="font-mono text-sm font-bold text-slate-200 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <span>Weekly Focus Activity (Minutes)</span>
          </h3>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} fontFamily="monospace" />
                <YAxis stroke="#64748b" fontSize={11} fontFamily="monospace" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="minutes" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Heatmap Grid (365 days preview) */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4 font-mono">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" />
            <span>365-Day Activity Heatmap</span>
          </h3>
          <span className="text-xs text-slate-400">{heatmap.length} active days logged</span>
        </div>

        <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-950 border border-slate-800/80 overflow-x-auto">
          {heatmapDays.map((day) => {
            const colorClass =
              day.count >= 4
                ? 'bg-cyan-300'
                : day.count >= 2
                ? 'bg-cyan-500'
                : day.count >= 1
                ? 'bg-cyan-800'
                : 'bg-slate-900';
            return (
              <div
                key={day.date}
                title={`${day.date}: ${day.count} ${day.count === 1 ? 'activity' : 'activities'}`}
                className={`w-3 h-3 rounded-xs transition-colors ${colorClass}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

