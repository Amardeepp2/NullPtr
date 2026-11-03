import React from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  RefreshCw,
  Share2,
  GitPullRequest,
  Terminal,
  Zap,
  ArrowRight,
  CheckCircle2,
  Flame,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="space-y-20 py-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-16 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-950/60 border border-cyan-800/60 text-cyan-400 font-mono text-xs shadow-inner">
          <Terminal className="w-3.5 h-3.5" />
          <span>&gt; Placement Prep Platform for CS Students</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight">
          <span className="font-mono text-cyan-400">∅*</span> Null Pointer
        </h1>

        <p className="text-lg sm:text-2xl text-slate-300 font-mono max-w-3xl mx-auto font-light">
          <span className="text-cyan-400 font-bold">Learn</span> &rarr;{' '}
          <span className="text-emerald-400 font-bold">Track</span> &rarr;{' '}
          <span className="text-amber-400 font-bold">Revise</span>
          <span className="text-slate-500"> + Community Hub</span>
        </p>

        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Master DSA with in-app Judge0 code execution, sync public stats from LeetCode &amp; Codeforces, retain concepts via automated spaced repetition, and access placement study materials via KNest.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            to="/register"
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-sm shadow-lg shadow-cyan-500/25 transition-all hover:scale-105"
          >
            <span>Start Free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/practice"
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-mono text-sm transition-all"
          >
            <Code2 className="w-4 h-4 text-cyan-400" />
            <span>Try Problem Workspace</span>
          </Link>
        </div>

        {/* Terminal Teaser Box */}
        <div className="max-w-xl mx-auto mt-10 rounded-2xl bg-slate-950/90 border border-slate-800 p-5 text-left font-mono text-xs shadow-2xl space-y-2">
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3 text-slate-500">
            <span className="w-3 h-3 rounded-full bg-rose-500/80" />
            <span className="w-3 h-3 rounded-full bg-amber-500/80" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
            <span className="ml-2 text-slate-400">nullpointer-engine // bash</span>
          </div>
          <p className="text-slate-400">&gt; npm run sync:platforms --handle=coder_zero</p>
          <p className="text-emerald-400">&gt; [OK] LeetCode: 247 solved | Codeforces: 65 solved</p>
          <p className="text-cyan-400">&gt; [OK] Judge0: Submission passed 4/4 test cases (42ms)</p>
          <p className="text-amber-400">&gt; [Spaced Repetition] Scheduled next review in 3 days</p>
        </div>
      </section>

      {/* 4 Pillars Feature Grid */}
      <section className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-slate-100">
            Built for Serious Placement Prep
          </h2>
          <p className="text-slate-400 text-sm">
            Everything you need from fundamentals to competitive mock interviews in one unified workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Module 1 */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Code2 className="w-5 h-5" />
            </div>
            <h3 className="font-mono font-bold text-slate-100">In-App Practice</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Code directly in Monaco Editor in C++, Java, Python, or JS. Judged via Judge0 with sample &amp; hidden test cases.
            </p>
          </div>

          {/* Module 2 */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <GitPullRequest className="w-5 h-5" />
            </div>
            <h3 className="font-mono font-bold text-slate-100">Unified Track</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Public GraphQL &amp; API sync with LeetCode and Codeforces. One combined dashboard, difficulty split &amp; 365-day heatmap.
            </p>
          </div>

          {/* Module 3 */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-amber-500/40 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="font-mono font-bold text-slate-100">Spaced Revision</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Automatic intervals (3, 7, 21, 45 days) scheduled upon your first accepted solve. Daily email &amp; Telegram reminders.
            </p>
          </div>

          {/* Module 4 */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-purple-500/40 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Share2 className="w-5 h-5" />
            </div>
            <h3 className="font-mono font-bold text-slate-100">KNest Hub</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Community library for peer-reviewed notes, PDFs, interview experiences, voting, trending materials &amp; top contributors.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

