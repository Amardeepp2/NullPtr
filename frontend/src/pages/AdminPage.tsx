import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  Shield,
  AlertTriangle,
  Users,
  Database,
  CheckCircle,
  XCircle,
  Trash2,
  Ban,
  EyeOff,
  RefreshCw,
  Search,
} from 'lucide-react';

export const AdminPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'reports' | 'users' | 'imports'>('reports');
  const [userSearch, setUserSearch] = useState('');

  // Fetch Reports Queue
  const { data: reports, isLoading: isReportsLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.fetchWithAuth<any[]>('/admin/reports'),
  });

  // Fetch Platform Stats
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.fetchWithAuth<any>('/admin/stats'),
  });

  // Fetch Users
  const { data: usersData, isLoading: isUsersLoading } = useQuery({
    queryKey: ['admin-users', userSearch],
    queryFn: () => {
      const url = userSearch ? `/admin/users?search=${encodeURIComponent(userSearch)}` : '/admin/users';
      return api.fetchWithAuth<any>(url);
    },
    enabled: activeTab === 'users',
  });

  // Fetch Import Runs
  const { data: importRuns } = useQuery({
    queryKey: ['admin-imports'],
    queryFn: () => api.fetchWithAuth<any[]>('/admin/imports'),
    enabled: activeTab === 'imports',
  });

  // Resolve Report Mutation
  const resolveMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'DISMISS' | 'HIDE_RESOURCE' | 'REMOVE_RESOURCE' }) =>
      api.fetchWithAuth(`/admin/reports/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  // Ban User Mutation
  const banMutation = useMutation({
    mutationFn: (userId: string) => {
      const reason = prompt('Reason for banning user:') || 'Violation of community guidelines';
      return api.fetchWithAuth(`/admin/users/${userId}/ban`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  // Unban User Mutation
  const unbanMutation = useMutation({
    mutationFn: (userId: string) =>
      api.fetchWithAuth(`/admin/users/${userId}/unban`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const users = usersData?.items || [];

  return (
    <div className="space-y-8 font-mono">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Shield className="w-6 h-6 text-amber-400" />
            <span>Administrator Control Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Platform moderation, user bans, content ingestion pipelines, and health analytics.
          </p>
        </div>
      </div>

      {/* Stats Ribbon */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Users</div>
            <div className="text-xl font-bold text-slate-100">{stats.totalUsers}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Problems</div>
            <div className="text-xl font-bold text-cyan-400">{stats.totalProblems}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Submissions</div>
            <div className="text-xl font-bold text-emerald-400">{stats.totalSubmissions}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">KNest Materials</div>
            <div className="text-xl font-bold text-purple-400">{stats.totalResources}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase">Open Reports</div>
            <div className="text-xl font-bold text-rose-400">{stats.openReports}</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-xs">
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl font-semibold transition-colors ${
            activeTab === 'reports'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Moderation Reports ({reports?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl font-semibold transition-colors ${
            activeTab === 'users'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          User Accounts
        </button>

        <button
          onClick={() => setActiveTab('imports')}
          className={`px-4 py-2 rounded-xl font-semibold transition-colors ${
            activeTab === 'imports'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Data Ingestion Pipeline
        </button>
      </div>

      {/* Tab: Moderation Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {isReportsLoading ? (
            <div className="p-8 text-center text-slate-500">Loading reports queue...</div>
          ) : (reports || []).length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 text-xs">
              🎉 Moderation queue is clean. Zero pending reports!
            </div>
          ) : (
            <div className="space-y-3">
              {(reports || []).map((rep: any) => (
                <div
                  key={rep.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200 text-sm">
                        {rep.resource?.title || 'Unknown Material'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-950 text-rose-400 border border-rose-900">
                        Status: {rep.resource?.status}
                      </span>
                    </div>

                    <p className="text-slate-300">
                      Reason: <strong className="text-amber-400">"{rep.reason}"</strong>
                    </p>

                    <div className="text-[11px] text-slate-500">
                      Reported by {rep.reporter?.username} ({rep.reporter?.email}) • Author:{' '}
                      {rep.resource?.author?.username}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => resolveMutation.mutate({ id: rep.id, action: 'DISMISS' })}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => resolveMutation.mutate({ id: rep.id, action: 'HIDE_RESOURCE' })}
                      className="px-3 py-1.5 rounded-lg bg-amber-600/20 text-amber-400 hover:bg-amber-600/30 border border-amber-600/40"
                    >
                      Hide
                    </button>
                    <button
                      onClick={() => resolveMutation.mutate({ id: rep.id, action: 'REMOVE_RESOURCE' })}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-slate-100 font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Users Management */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search user by username or email..."
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-hidden"
            />
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 divide-y divide-slate-800 text-xs overflow-hidden">
            {users.map((u: any) => (
              <div key={u.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-200">{u.username}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                      {u.role}
                    </span>
                    {u.isBanned && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950 text-rose-400 border border-rose-900">
                        Banned
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {u.email} • {u.institute || 'No institute'} • Solves: {u._count?.submissions || 0}
                  </div>
                </div>

                <div>
                  {u.role !== 'ADMIN' && (
                    u.isBanned ? (
                      <button
                        onClick={() => unbanMutation.mutate(u.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-600/40 text-[11px] font-semibold"
                      >
                        Unban User
                      </button>
                    ) : (
                      <button
                        onClick={() => banMutation.mutate(u.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-400 border border-rose-600/40 text-[11px] font-semibold"
                      >
                        Ban User
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Import Runs */}
      {activeTab === 'imports' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Data Folder Import History</h3>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 divide-y divide-slate-800 text-xs overflow-hidden">
            {(importRuns || []).map((run: any) => (
              <div key={run.id} className="p-4 space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-slate-200">{run.kind}</span>
                  <span
                    className={`font-semibold ${
                      run.status === 'COMPLETED' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {run.status}
                  </span>
                </div>
                <div className="text-slate-400 text-[11px]">
                  Stats: {JSON.stringify(run.stats || {})}
                </div>
                <div className="text-slate-500 text-[10px]">
                  Timestamp: {new Date(run.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

