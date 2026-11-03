import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  GitPullRequest,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
} from 'lucide-react';

export const PlatformsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [platform, setPlatform] = useState<'LEETCODE' | 'CODEFORCES'>('LEETCODE');
  const [handle, setHandle] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Fetch linked accounts and stats
  const { data: statsData, isLoading } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: () => api.fetchWithAuth<any>('/platforms/stats'),
  });

  // Link Handle Mutation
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

  // Sync Mutation
  const syncMutation = useMutation({
    mutationFn: (plat: string) =>
      api.fetchWithAuth(`/platforms/${plat}/sync`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-stats'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  // Unlink Mutation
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
    <div className="max-w-4xl mx-auto space-y-8 font-mono">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <GitPullRequest className="w-6 h-6 text-cyan-400" />
          <span>Competitive Platform Adapters</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Sync your public solved counts from LeetCode and Codeforces using only your handle. No passwords required.
        </p>
      </div>

      {/* Link New Account Box */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-200">Connect a Platform Handle</h3>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            linkMutation.mutate();
          }}
          className="flex flex-wrap items-center gap-3 text-xs"
        >
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-hidden"
          >
            <option value="LEETCODE">LeetCode (GraphQL)</option>
            <option value="CODEFORCES">Codeforces (Official API)</option>
          </select>

          <input
            type="text"
            required
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="Your public handle / username"
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden focus:border-cyan-500"
          />

          <button
            type="submit"
            disabled={linkMutation.isPending || !handle.trim()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{linkMutation.isPending ? 'Verifying...' : 'Link Handle'}</span>
          </button>
        </form>
      </div>

      {/* Linked Accounts List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-200">Active Platform Integrations</h3>

        {isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading linked accounts...</div>
        ) : accounts.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900/40 border border-slate-800 text-slate-400 text-xs">
            No platforms linked yet. Link your LeetCode or Codeforces account above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map((acc: any) => {
              const raw = acc.rawStats || {};
              return (
                <div
                  key={acc.id}
                  className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                        {acc.platform}
                      </span>
                      <h4 className="text-lg font-bold text-slate-100">{acc.handle}</h4>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => syncMutation.mutate(acc.platform)}
                        disabled={syncMutation.isPending}
                        className="p-2 text-slate-400 hover:text-cyan-400 rounded-lg hover:bg-slate-800 transition-colors"
                        title="Sync Now"
                      >
                        <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => unlinkMutation.mutate(acc.platform)}
                        className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                        title="Unlink"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Solved stats snapshot */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500">Total Solved</div>
                      <div className="text-base font-bold text-slate-200">{raw.totalSolved || 0}</div>
                    </div>
                    {acc.platform === 'LEETCODE' && (
                      <>
                        <div>
                          <div className="text-[10px] text-slate-500">Medium</div>
                          <div className="text-base font-bold text-amber-400">{raw.mediumSolved || 0}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Hard</div>
                          <div className="text-base font-bold text-rose-400">{raw.hardSolved || 0}</div>
                        </div>
                      </>
                    )}
                    {acc.platform === 'CODEFORCES' && (
                      <>
                        <div>
                          <div className="text-[10px] text-slate-500">Rating</div>
                          <div className="text-base font-bold text-cyan-400">{raw.rating || 'Unrated'}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Rank</div>
                          <div className="text-base font-bold text-purple-400 capitalize">{raw.rank || 'N/A'}</div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Status: <strong className="text-emerald-400">{acc.lastSyncStatus}</strong></span>
                    <span>Last Synced: {acc.lastSyncedAt ? new Date(acc.lastSyncedAt).toLocaleTimeString() : 'Never'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Synced Solves List */}
      {recentSolves.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-200">Recently Synced Solves</h3>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 divide-y divide-slate-800 text-xs overflow-hidden">
            {recentSolves.slice(0, 8).map((solve: any) => (
              <div key={solve.id} className="p-3.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-200">{solve.title}</span>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {solve.platform} • Solved on {new Date(solve.solvedAt).toLocaleDateString()}
                  </div>
                </div>
                {solve.difficulty && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                    {solve.difficulty}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

