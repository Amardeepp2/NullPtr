import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { GitPullRequest, RefreshCw, Trash2, Plus, AlertCircle } from 'lucide-react';

export const PlatformsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [platform, setPlatform] = useState<'LEETCODE' | 'CODEFORCES'>('LEETCODE');
  const [handle, setHandle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: statsData, isLoading } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: () => api.fetchWithAuth<any>('/platforms/stats'),
  });

  const linkMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth('/platforms/link', {
        method: 'POST',
        body: JSON.stringify({ platform, handle }),
      }),
    onSuccess: () => {
      setHandle('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['platform-stats'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (err: any) => {
      setError(err.message || 'Failed to link account');
    },
  });

  const syncMutation = useMutation({
    mutationFn: (plat: string) =>
      api.fetchWithAuth(`/platforms/${plat}/sync`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-stats'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: (plat: string) =>
      api.fetchWithAuth(`/platforms/${plat}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-stats'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  const accounts = statsData?.accounts || [];
  const recentSolves = statsData?.recentSolves || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
          <GitPullRequest className="w-5 h-5" style={{ color: 'var(--brand-text)' }} />
          <span>Connected Platforms</span>
        </h1>
        <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Sync your public LeetCode and Codeforces stats using only your username. No passwords required.
        </p>
      </div>

      {/* Link Handle Card */}
      <div className="np-surface rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold">Link a Coding Handle</h2>

        {error && (
          <div
            className="flex items-center gap-2 p-3 rounded-md border text-xs"
            style={{
              backgroundColor: 'var(--hard-soft)',
              borderColor: 'var(--hard)',
              color: 'var(--hard)',
            }}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            linkMutation.mutate();
          }}
          className="flex flex-wrap items-center gap-2.5 text-xs"
        >
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as any)}
            className="px-3 py-2 rounded-md np-input font-medium"
          >
            <option value="LEETCODE">LeetCode</option>
            <option value="CODEFORCES">Codeforces</option>
          </select>

          <input
            type="text"
            required
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="Public handle / username"
            className="flex-1 min-w-[200px] px-3 py-2 rounded-md np-input text-sm"
          />

          <button
            type="submit"
            disabled={linkMutation.isPending || !handle.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md np-btn-primary disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{linkMutation.isPending ? 'Verifying...' : 'Link Handle'}</span>
          </button>
        </form>
      </div>

      {/* Accounts Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Linked Accounts</h2>

        {isLoading ? (
          <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Loading linked accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div className="np-surface rounded-lg p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No accounts connected yet. Link your LeetCode or Codeforces handle above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map((acc: any) => {
              const raw = acc.rawStats || {};
              const isLC = acc.platform === 'LEETCODE';
              return (
                <div key={acc.id} className="np-surface rounded-lg p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                        style={{
                          backgroundColor: isLC ? 'var(--accent-amber-soft)' : 'var(--accent-blue-soft)',
                          color: isLC ? 'var(--accent-amber)' : 'var(--accent-blue)',
                        }}
                      >
                        {acc.platform}
                      </span>
                      <h3 className="text-lg font-bold font-mono mt-1">{acc.handle}</h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => syncMutation.mutate(acc.platform)}
                        disabled={syncMutation.isPending}
                        className="p-2 rounded-md hover:bg-[var(--bg-elevated)] transition-colors"
                        style={{ color: 'var(--text-secondary)' }}
                        title="Sync now"
                      >
                        <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => unlinkMutation.mutate(acc.platform)}
                        className="p-2 rounded-md hover:bg-[var(--bg-elevated)] transition-colors"
                        style={{ color: 'var(--hard)' }}
                        title="Unlink account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-3 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Solved</div>
                      <div className="text-lg font-bold font-mono">{raw.totalSolved || 0}</div>
                    </div>
                    {isLC ? (
                      <>
                        <div className="p-3 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Medium</div>
                          <div className="text-lg font-bold font-mono" style={{ color: 'var(--medium)' }}>
                            {raw.mediumSolved || 0}
                          </div>
                        </div>
                        <div className="p-3 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Hard</div>
                          <div className="text-lg font-bold font-mono" style={{ color: 'var(--hard)' }}>
                            {raw.hardSolved || 0}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-3 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Rating</div>
                          <div className="text-lg font-bold font-mono" style={{ color: 'var(--accent-blue)' }}>
                            {raw.rating || '—'}
                          </div>
                        </div>
                        <div className="p-3 rounded-md" style={{ backgroundColor: 'var(--bg-code)' }}>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Rank</div>
                          <div className="text-sm font-bold capitalize mt-1" style={{ color: 'var(--brand-text)' }}>
                            {raw.rank || 'Unrated'}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex justify-between text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                    <span>
                      Status:{' '}
                      <strong style={{ color: acc.lastSyncStatus === 'OK' ? 'var(--easy)' : 'var(--medium)' }}>
                        {acc.lastSyncStatus}
                      </strong>
                    </span>
                    <span>
                      Last synced: {acc.lastSyncedAt ? new Date(acc.lastSyncedAt).toLocaleTimeString() : 'Never'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Synced Solves Table (Codeforces style) */}
      {recentSolves.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Recent Accepted Submissions</h2>
          <div className="np-surface rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-main)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="py-2.5 px-4 font-medium">Problem</th>
                  <th className="py-2.5 px-4 font-medium">Platform</th>
                  <th className="py-2.5 px-4 font-medium">Difficulty</th>
                  <th className="py-2.5 px-4 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentSolves.slice(0, 10).map((solve: any, idx: number) => (
                  <tr
                    key={solve.id}
                    style={{ backgroundColor: idx % 2 === 1 ? 'var(--bg-code)' : 'transparent' }}
                  >
                    <td className="py-2.5 px-4 font-medium">{solve.title}</td>
                    <td className="py-2.5 px-4 font-mono" style={{ color: 'var(--text-secondary)' }}>
                      {solve.platform}
                    </td>
                    <td className="py-2.5 px-4">
                      {solve.difficulty ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                          {solve.difficulty}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono" style={{ color: 'var(--text-muted)' }}>
                      {new Date(solve.solvedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
