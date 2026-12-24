import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import {
  Search,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const DIFF_TABS = [
  { label: 'All', value: '' },
  { label: 'Easy', value: 'EASY' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'Hard', value: 'HARD' },
];

export const PracticeListPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('');
  const [status, setStatus] = useState<string>('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['problems', page, search, difficulty, status],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        status,
      });
      if (search) params.set('search', search);
      if (difficulty) params.set('difficulty', difficulty);

      return api.fetchWithAuth<any>(`/problems?${params.toString()}`);
    },
  });

  const problems = data?.items || [];
  const totalPages = data?.totalPages || 1;
  const totalCount = data?.total ?? problems.length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Problemset</h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Practice curated DSA problems with live test cases and verdict feedback.
          </p>
        </div>
        <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          {totalCount} problems
        </span>
      </div>

      {/* Filter Toolbar (LeetCode Style) */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search questions..."
            className="w-full pl-9 pr-3 py-2 rounded-md np-input text-xs sm:text-sm"
          />
        </div>

        {/* Difficulty Pills */}
        <div
          className="inline-flex items-center p-1 rounded-md border gap-0.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-main)',
          }}
        >
          {DIFF_TABS.map((tab) => {
            const active = difficulty === tab.value;
            const activeColor =
              tab.value === 'EASY'
                ? 'var(--easy)'
                : tab.value === 'MEDIUM'
                ? 'var(--medium)'
                : tab.value === 'HARD'
                ? 'var(--hard)'
                : 'var(--text-primary)';
            return (
              <button
                key={tab.label}
                onClick={() => {
                  setDifficulty(tab.value);
                  setPage(1);
                }}
                className="px-3 py-1 rounded text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? activeColor : 'var(--text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Status Select */}
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-md np-input text-xs font-medium"
        >
          <option value="ALL">Status: All</option>
          <option value="SOLVED">Solved</option>
          <option value="ATTEMPTED">Attempted</option>
          <option value="UNATTEMPTED">Todo</option>
        </select>
      </div>

      {/* Problem Table */}
      <div className="np-surface rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr
                className="border-b text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-main)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="py-3 px-4 w-16 font-medium text-center">Status</th>
                <th className="py-3 px-4 font-medium">Title</th>
                <th className="py-3 px-4 font-medium hidden md:table-cell">Topics</th>
                <th className="py-3 px-4 w-28 font-medium">Difficulty</th>
                <th className="py-3 px-4 w-28 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-b" style={{ borderColor: 'var(--border-main)' }}>
                    <td colSpan={5} className="py-4 px-4">
                      <div className="h-4 rounded" style={{ backgroundColor: 'var(--bg-elevated)' }} />
                    </td>
                  </tr>
                ))
              ) : problems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    No problems match your current filters.
                  </td>
                </tr>
              ) : (
                problems.map((problem: any, idx: number) => (
                  <tr
                    key={problem.id}
                    className="transition-colors hover:bg-[var(--bg-elevated)]"
                    style={{
                      backgroundColor: idx % 2 === 1 ? 'var(--bg-code)' : 'transparent',
                    }}
                  >
                    <td className="py-3 px-4 text-center">
                      {problem.userStatus === 'SOLVED' ? (
                        <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: 'var(--easy)' }} />
                      ) : problem.userStatus === 'ATTEMPTED' ? (
                        <Clock className="w-4 h-4 mx-auto" style={{ color: 'var(--medium)' }} />
                      ) : (
                        <span
                          className="block w-3.5 h-3.5 rounded-full border mx-auto"
                          style={{ borderColor: 'var(--border-strong)' }}
                        />
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Link
                        to={`/practice/${problem.slug}`}
                        className="font-medium hover:underline"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <span className="font-mono text-xs mr-2" style={{ color: 'var(--text-muted)' }}>
                          {(page - 1) * 20 + idx + 1}.
                        </span>
                        {problem.title}
                      </Link>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <div className="flex flex-wrap gap-1.5">
                        {problem.topics?.map((t: any) => (
                          <span
                            key={t.id}
                            className="px-2 py-0.5 rounded text-[11px] font-medium"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {t.title}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                          problem.difficulty === 'EASY'
                            ? 'badge-easy'
                            : problem.difficulty === 'MEDIUM'
                            ? 'badge-medium'
                            : 'badge-hard'
                        }`}
                      >
                        {problem.difficulty === 'EASY'
                          ? 'Easy'
                          : problem.difficulty === 'MEDIUM'
                          ? 'Medium'
                          : 'Hard'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/practice/${problem.slug}`}
                        className="inline-flex items-center px-3 py-1 rounded text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: 'var(--brand-soft)',
                          color: 'var(--brand-text)',
                        }}
                      >
                        Solve
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            className="flex items-center justify-between px-4 py-3 border-t text-xs"
            style={{ borderColor: 'var(--border-main)', color: 'var(--text-secondary)' }}
          >
            <span className="font-mono">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-2.5 py-1.5 rounded np-btn-secondary disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-2.5 py-1.5 rounded np-btn-secondary disabled:opacity-40 flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
