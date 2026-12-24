import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import {
  Flame,
  Clock,
  RefreshCw,
  ArrowRight,
  Code2,
  GitPullRequest,
  BookOpen,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const { data: summary, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.fetchWithAuth<any>('/dashboard/summary'),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
        <div className="lg:col-span-4 space-y-5">
          <div className="h-72 rounded-lg np-surface" />
          <div className="h-44 rounded-lg np-surface" />
        </div>
        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-lg np-surface" />
            ))}
          </div>
          <div className="h-60 rounded-lg np-surface" />
          <div className="h-44 rounded-lg np-surface" />
        </div>
      </div>
    );
  }

  const solved = summary?.solvedStats || {
    total: 0,
    inApp: 0,
    leetCode: 0,
    codeforces: 0,
    byDifficulty: { easy: 0, medium: 0, hard: 0 },
  };
  const streak = summary?.streak || { current: 0, longest: 0, isActiveToday: false };
  const revision = summary?.revision || { dueCount: 0 };
  const study = summary?.study || { totalMinutesToday: 0, totalMinutesWeek: 0 };
  const heatmap: Array<{ date: string; count: number }> = summary?.heatmap || [];
  const weeklyData: Array<{ day: string; date: string; minutes: number }> =
    summary?.weeklyActivity || [];

  // Build 52-week × 7-day real contribution grid (GitHub / LeetCode calendar style)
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

  // Segmented SVG donut metrics (LeetCode style)
  const easy = solved.byDifficulty.easy || 0;
  const medium = solved.byDifficulty.medium || 0;
  const hard = solved.byDifficulty.hard || 0;
  const diffTotal = easy + medium + hard;
  const denom = diffTotal > 0 ? diffTotal : 1;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const easyLen = diffTotal > 0 ? (easy / denom) * circumference : 0;
  const medLen = diffTotal > 0 ? (medium / denom) * circumference : 0;
  const hardLen = diffTotal > 0 ? (hard / denom) * circumference : 0;

  return (
    <div className="space-y-5">
      {/* Compact Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {user?.username ? `Welcome back, ${user.username}` : 'Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Combined progress across NullPointer, LeetCode, Codeforces, and spaced revision.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {revision.dueCount > 0 && (
            <Link
              to="/revision"
              className="px-3.5 py-2 rounded-md text-xs np-btn-secondary flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--accent-amber)' }} />
              <span>{revision.dueCount} Due</span>
            </Link>
          )}
          <Link
            to="/practice"
            className="px-4 py-2 rounded-md text-xs np-btn-primary flex items-center gap-1.5"
          >
            <span>Solve Problems</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main 2-Column LeetCode-Style Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Solved Donut + Platform Breakdown + Quick Access */}
        <div className="lg:col-span-4 space-y-5">
          {/* LeetCode-style Solved Problems Donut Card */}
          <div className="np-surface rounded-lg p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Solved Problems</h2>
              <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                Total: {solved.total}
              </span>
            </div>

            <div className="flex items-center gap-6">
              {/* SVG Segmented Ring */}
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="var(--bg-elevated)"
                    strokeWidth="9"
                  />
                  {easyLen > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="var(--easy)"
                      strokeWidth="9"
                      strokeDasharray={`${easyLen} ${circumference}`}
                      strokeDashoffset={0}
                      strokeLinecap="round"
                    />
                  )}
                  {medLen > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="var(--medium)"
                      strokeWidth="9"
                      strokeDasharray={`${medLen} ${circumference}`}
                      strokeDashoffset={-easyLen}
                      strokeLinecap="round"
                    />
                  )}
                  {hardLen > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="var(--hard)"
                      strokeWidth="9"
                      strokeDasharray={`${hardLen} ${circumference}`}
                      strokeDashoffset={-(easyLen + medLen)}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold font-mono leading-none">{solved.total}</span>
                  <span className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                    Solved
                  </span>
                </div>
              </div>

              {/* Easy / Medium / Hard Stacked Pills */}
              <div className="flex-1 space-y-2.5 text-xs">
                <div className="p-2 rounded-md flex items-center justify-between" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  <span className="font-semibold" style={{ color: 'var(--easy)' }}>Easy</span>
                  <span className="font-mono font-bold">{easy}</span>
                </div>
                <div className="p-2 rounded-md flex items-center justify-between" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  <span className="font-semibold" style={{ color: 'var(--medium)' }}>Med.</span>
                  <span className="font-mono font-bold">{medium}</span>
                </div>
                <div className="p-2 rounded-md flex items-center justify-between" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  <span className="font-semibold" style={{ color: 'var(--hard)' }}>Hard</span>
                  <span className="font-mono font-bold">{hard}</span>
                </div>
              </div>
            </div>

            {/* Platform Source Breakdown */}
            <div
              className="pt-4 border-t grid grid-cols-3 gap-2 text-center"
              style={{ borderColor: 'var(--border-main)' }}
            >
              <div className="p-2 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>In-App</div>
                <div className="text-sm font-bold font-mono mt-0.5" style={{ color: 'var(--brand-text)' }}>
                  {solved.inApp}
                </div>
              </div>
              <div className="p-2 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>LeetCode</div>
                <div className="text-sm font-bold font-mono mt-0.5" style={{ color: 'var(--accent-amber)' }}>
                  {solved.leetCode}
                </div>
              </div>
              <div className="p-2 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Codeforces</div>
                <div className="text-sm font-bold font-mono mt-0.5" style={{ color: 'var(--accent-blue)' }}>
                  {solved.codeforces}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="np-surface rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold">Quick Links</h2>
            <div className="space-y-1.5 text-xs">
              <Link
                to="/practice"
                className="flex items-center justify-between p-2.5 rounded-md transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <Code2 className="w-4 h-4" style={{ color: 'var(--brand-text)' }} />
                  Practice Problemset
                </span>
                <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              </Link>
              <Link
                to="/learn"
                className="flex items-center justify-between p-2.5 rounded-md transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <BookOpen className="w-4 h-4" style={{ color: 'var(--easy)' }} />
                  CS Core &amp; DSA Guides
                </span>
                <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              </Link>
              <Link
                to="/platforms"
                className="flex items-center justify-between p-2.5 rounded-md transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <GitPullRequest className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} />
                  Sync LeetCode &amp; Codeforces
                </span>
                <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Stats Row + Weekly Focus Chart + 365-Day Heatmap */}
        <div className="lg:col-span-8 space-y-5">
          {/* 3 Compact KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="np-surface rounded-lg p-4 flex items-center gap-3.5">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }}
              >
                <Flame className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Active Streak</div>
                <div className="text-xl font-bold font-mono leading-tight">
                  {streak.current} <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>days</span>
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Best: {streak.longest}d
                </div>
              </div>
            </div>

            <div className="np-surface rounded-lg p-4 flex items-center gap-3.5">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }}
              >
                <RefreshCw className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Revision Queue</div>
                <div className="text-xl font-bold font-mono leading-tight">
                  {revision.dueCount} <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>due</span>
                </div>
                <div className="text-[11px] mt-0.5">
                  {revision.dueCount > 0 ? (
                    <Link to="/revision" className="hover:underline" style={{ color: 'var(--accent-blue)' }}>
                      Review now →
                    </Link>
                  ) : (
                    <span style={{ color: 'var(--easy)' }}>All caught up</span>
                  )}
                </div>
              </div>
            </div>

            <div className="np-surface rounded-lg p-4 flex items-center gap-3.5">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue)' }}
              >
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Focus Time</div>
                <div className="text-xl font-bold font-mono leading-tight">
                  {study.totalMinutesToday} <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>min today</span>
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Week: {study.totalMinutesWeek} min
                </div>
              </div>
            </div>
          </div>

          {/* 365-Day Activity Heatmap (Proper 7×52 GitHub / LeetCode Calendar Grid) */}
          <div className="np-surface rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4" style={{ color: 'var(--brand-text)' }} />
                <span>Submissions &amp; Activity (Past Year)</span>
              </h2>
              <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                {heatmap.length} active days
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div
                className="inline-grid grid-flow-col grid-rows-7 gap-[3px]"
                role="grid"
                aria-label="365-day activity heatmap"
              >
                {heatmapDays.map((day) => {
                  const bg =
                    day.count >= 4
                      ? 'var(--heat-4)'
                      : day.count >= 2
                      ? 'var(--heat-3)'
                      : day.count >= 1
                      ? 'var(--heat-2)'
                      : 'var(--heat-0)';
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.count} ${day.count === 1 ? 'activity' : 'activities'}`}
                      className="w-[11px] h-[11px] rounded-[2px]"
                      style={{ backgroundColor: bg }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span>Less</span>
              {['var(--heat-0)', 'var(--heat-1)', 'var(--heat-2)', 'var(--heat-3)', 'var(--heat-4)'].map((color) => (
                <span key={color} className="w-[11px] h-[11px] rounded-[2px]" style={{ backgroundColor: color }} />
              ))}
              <span>More</span>
            </div>
          </div>

          {/* Weekly Focus Chart */}
          <div className="np-surface rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Weekly Focus Activity</h2>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Minutes per day</span>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-main)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke="var(--text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-elevated)', opacity: 0.6 }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="minutes" fill="var(--brand)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
