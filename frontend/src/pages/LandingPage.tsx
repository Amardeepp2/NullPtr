import React from 'react';
import { Link } from 'react-router-dom';
import { useThemeStore } from '../store/themeStore';
import {
  Code2,
  BookOpen,
  RefreshCw,
  Share2,
  GitPullRequest,
  ArrowRight,
  CheckCircle2,
  Flame,
  Sun,
  Moon,
  Clock,
  TrendingUp,
} from 'lucide-react';

const SAMPLE_PROBLEMS = [
  { id: 1, title: 'Two Sum', topic: 'Arrays', difficulty: 'Easy', status: 'solved', acc: '54.2%' },
  { id: 2, title: 'Longest Increasing Subsequence', topic: 'DP', difficulty: 'Medium', status: 'solved', acc: '56.8%' },
  { id: 3, title: 'Binary Tree Maximum Path Sum', topic: 'Trees', difficulty: 'Hard', status: 'attempted', acc: '40.5%' },
  { id: 4, title: 'Merge Intervals', topic: 'Sorting', difficulty: 'Medium', status: 'todo', acc: '48.1%' },
];

export const LandingPage: React.FC = () => {
  const { isDark, toggleTheme } = useThemeStore();

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Top Navbar */}
      <header
        className="sticky top-0 z-40 border-b"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-main)',
        }}
      >
        <div className="max-w-[1320px] mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-md flex items-center justify-center font-mono font-bold text-sm"
                style={{
                  backgroundColor: 'var(--brand)',
                  color: isDark ? '#0b140d' : '#ffffff',
                }}
              >
                ∅*
              </div>
              <span className="font-bold text-[15px] tracking-tight">NullPointer</span>
            </Link>

            <nav className="hidden md:flex items-center gap-5 text-[13.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              <Link to="/practice" className="hover:opacity-80">Problems</Link>
              <Link to="/learn" className="hover:opacity-80">Learn</Link>
              <Link to="/knest" className="hover:opacity-80">KNest</Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link to="/login" className="px-3.5 py-1.5 rounded-md text-xs np-btn-secondary">
              Sign In
            </Link>
            <Link to="/register" className="px-3.5 py-1.5 rounded-md text-xs np-btn-primary">
              Create Account
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border"
                style={{
                  backgroundColor: 'var(--brand-soft)',
                  borderColor: 'var(--brand)',
                  color: 'var(--brand-text)',
                }}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>DSA Practice · CS Fundamentals · Placement Hub</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                A focused workspace to{' '}
                <span style={{ color: 'var(--brand)' }}>master interviews</span>.
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
                Read structured OS, DBMS, CN, OOP, and System Design guides, solve DSA problems with live test cases, sync your LeetCode &amp; Codeforces stats, and retain patterns with spaced repetition.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm np-btn-primary"
                >
                  <span>Start Practicing Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/practice"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm np-btn-secondary"
                >
                  <Code2 className="w-4 h-4" />
                  <span>Browse Problems</span>
                </Link>
              </div>

              {/* Clean Stats Row */}
              <div
                className="grid grid-cols-3 gap-4 pt-6 border-t max-w-md"
                style={{ borderColor: 'var(--border-main)' }}
              >
                <div>
                  <div className="text-xl font-bold font-mono">18+</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>CS Core Guides</div>
                </div>
                <div>
                  <div className="text-xl font-bold font-mono">5</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Judge Languages</div>
                </div>
                <div>
                  <div className="text-xl font-bold font-mono">2</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Platform Syncs</div>
                </div>
              </div>
            </div>

            {/* Right: Authentic LeetCode / CF Style Preview Card */}
            <div className="lg:col-span-6 space-y-3">
              {/* Mini Progress Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="np-surface rounded-lg p-3.5">
                  <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Easy</div>
                  <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                    <span className="text-lg font-bold" style={{ color: 'var(--easy)' }}>124</span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>/ 180</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="h-full rounded-full" style={{ width: '69%', backgroundColor: 'var(--easy)' }} />
                  </div>
                </div>
                <div className="np-surface rounded-lg p-3.5">
                  <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Medium</div>
                  <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                    <span className="text-lg font-bold" style={{ color: 'var(--medium)' }}>98</span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>/ 240</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="h-full rounded-full" style={{ width: '41%', backgroundColor: 'var(--medium)' }} />
                  </div>
                </div>
                <div className="np-surface rounded-lg p-3.5">
                  <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Hard</div>
                  <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                    <span className="text-lg font-bold" style={{ color: 'var(--hard)' }}>25</span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>/ 80</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="h-full rounded-full" style={{ width: '31%', backgroundColor: 'var(--hard)' }} />
                  </div>
                </div>
              </div>

              {/* Mini Problem Table Preview */}
              <div className="np-surface rounded-lg overflow-hidden shadow-lg">
                <div
                  className="px-4 py-2.5 border-b flex items-center justify-between text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-main)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span>Problemset Preview</span>
                  <span className="flex items-center gap-1 font-mono" style={{ color: 'var(--brand-text)' }}>
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>LC + CF Synced</span>
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border-main)', color: 'var(--text-muted)' }}>
                        <th className="py-2.5 px-4 font-medium w-10">Status</th>
                        <th className="py-2.5 px-3 font-medium">Title</th>
                        <th className="py-2.5 px-3 font-medium">Difficulty</th>
                        <th className="py-2.5 px-4 font-medium text-right">Acceptance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SAMPLE_PROBLEMS.map((p, idx) => (
                        <tr
                          key={p.id}
                          style={{
                            backgroundColor: idx % 2 === 1 ? 'var(--bg-code)' : 'transparent',
                          }}
                        >
                          <td className="py-2.5 px-4">
                            {p.status === 'solved' ? (
                              <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--easy)' }} />
                            ) : p.status === 'attempted' ? (
                              <Clock className="w-4 h-4" style={{ color: 'var(--medium)' }} />
                            ) : (
                              <span className="block w-3.5 h-3.5 rounded-full border" style={{ borderColor: 'var(--border-strong)' }} />
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-medium">
                            <span className="mr-1.5 font-mono" style={{ color: 'var(--text-muted)' }}>{p.id}.</span>
                            {p.title}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className="font-medium"
                              style={{
                                color:
                                  p.difficulty === 'Easy'
                                    ? 'var(--easy)'
                                    : p.difficulty === 'Medium'
                                    ? 'var(--medium)'
                                    : 'var(--hard)',
                              }}
                            >
                              {p.difficulty}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>
                            {p.acc}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modules Grid (LeetCode Explore / GfG Style) */}
        <section
          className="border-t"
          style={{
            borderColor: 'var(--border-main)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-16 space-y-8">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight">Everything for placement prep in one place</h2>
              <p className="text-sm max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
                Structured like the coding platforms you already use every day — built for learning, tracking, and revision.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                to="/learn"
                className="rounded-lg p-5 border transition-colors hover:border-[var(--brand)] space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-main)' }}
              >
                <div
                  className="w-9 h-9 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }}
                >
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[15px]">Learn Tracks</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  In-depth CS Core guides for OS, DBMS, Computer Networks, OOP, System Design, and DSA patterns.
                </p>
              </Link>

              <Link
                to="/practice"
                className="rounded-lg p-5 border transition-colors hover:border-[var(--easy)] space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-main)' }}
              >
                <div
                  className="w-9 h-9 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: 'var(--easy-soft)', color: 'var(--easy)' }}
                >
                  <Code2 className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[15px]">Problem Workspace</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Split-pane Monaco editor with sample/hidden tests, submissions history, and problem-linked notes.
                </p>
              </Link>

              <Link
                to="/platforms"
                className="rounded-lg p-5 border transition-colors hover:border-[var(--accent-blue)] space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-main)' }}
              >
                <div
                  className="w-9 h-9 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue)' }}
                >
                  <GitPullRequest className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[15px]">Platform Sync</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Connect LeetCode &amp; Codeforces handles to combine solved counts, ratings, and activity heatmaps.
                </p>
              </Link>

              <Link
                to="/revision"
                className="rounded-lg p-5 border transition-colors hover:border-[var(--accent-amber)] space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-main)' }}
              >
                <div
                  className="w-9 h-9 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }}
                >
                  <RefreshCw className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[15px]">Spaced Revision &amp; KNest</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  3/7/21/45-day review queues, streak reminders via Email &amp; Telegram, plus shared campus notes.
                </p>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        className="border-t py-6 px-4 sm:px-6 text-xs"
        style={{
          borderColor: 'var(--border-main)',
          color: 'var(--text-muted)',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <div className="max-w-[1320px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold" style={{ color: 'var(--brand)' }}>∅*</span>
            <span>NullPointer — Placement &amp; Interview Prep Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/practice" className="hover:opacity-80">Problems</Link>
            <Link to="/learn" className="hover:opacity-80">Learn</Link>
            <Link to="/knest" className="hover:opacity-80 flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5" /> KNest
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
