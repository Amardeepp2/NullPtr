import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Shield, Search } from 'lucide-react';

export const AdminPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'reports' | 'users' | 'imports'>('reports');
  const [userSearch, setUserSearch] = useState('');

  const { data: reports, isLoading: isReportsLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.fetchWithAuth<any[]>('/admin/reports'),
  });

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.fetchWithAuth<any>('/admin/stats'),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users', userSearch],
    queryFn: () => {
      const url = userSearch ? `/admin/users?search=${encodeURIComponent(userSearch)}` : '/admin/users';
      return api.fetchWithAuth<any>(url);
    },
    enabled: activeTab === 'users',
  });

  const { data: importRuns } = useQuery({
    queryKey: ['admin-imports'],
    queryFn: () => api.fetchWithAuth<any[]>('/admin/imports'),
    enabled: activeTab === 'imports',
  });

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

  const unbanMutation = useMutation({
    mutationFn: (userId: string) =>
      api.fetchWithAuth(`/admin/users/${userId}/unban`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const users = usersData?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="w-5 h-5" style={{ color: 'var(--accent-amber)' }} />
          <span>Admin Console</span>
        </h1>
        <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Moderation queue, user management, and content import logs.
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Users', value: stats.totalUsers, color: 'var(--text-primary)' },
            { label: 'Problems', value: stats.totalProblems, color: 'var(--brand-text)' },
            { label: 'Submissions', value: stats.totalSubmissions, color: 'var(--easy)' },
            { label: 'KNest Files', value: stats.totalResources, color: 'var(--accent-blue)' },
            { label: 'Open Reports', value: stats.openReports, color: 'var(--hard)' },
          ].map((item) => (
            <div key={item.label} className="np-surface rounded-lg p-4">
              <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div className="text-xl font-bold font-mono mt-0.5" style={{ color: item.color }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b text-xs" style={{ borderColor: 'var(--border-main)' }}>
        {[
          { key: 'reports', label: `Reports (${reports?.length || 0})` },
          { key: 'users', label: 'Users' },
          { key: 'imports', label: 'Import History' },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className="relative px-4 py-2.5 font-medium transition-colors"
              style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
            >
              {tab.label}
              {active && (
                <span
                  className="absolute bottom-0 left-2 right-2 h-[2px] rounded-t"
                  style={{ backgroundColor: 'var(--accent-amber)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'reports' && (
        <div className="space-y-3">
          {isReportsLoading ? (
            <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>Loading reports...</div>
          ) : (reports || []).length === 0 ? (
            <div className="np-surface rounded-lg p-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Moderation queue is clean — no pending reports.
            </div>
          ) : (
            (reports || []).map((rep: any) => (
              <div
                key={rep.id}
                className="np-surface rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{rep.resource?.title || 'Unknown Material'}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold badge-hard">
                      {rep.resource?.status}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Reason: <strong style={{ color: 'var(--accent-amber)' }}>"{rep.reason}"</strong>
                  </p>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Reported by {rep.reporter?.username} ({rep.reporter?.email}) · Author: {rep.resource?.author?.username}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => resolveMutation.mutate({ id: rep.id, action: 'DISMISS' })}
                    className="px-3 py-1.5 rounded-md np-btn-secondary"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => resolveMutation.mutate({ id: rep.id, action: 'HIDE_RESOURCE' })}
                    className="px-3 py-1.5 rounded-md border font-semibold"
                    style={{
                      backgroundColor: 'var(--medium-soft)',
                      borderColor: 'var(--medium)',
                      color: 'var(--medium)',
                    }}
                  >
                    Hide
                  </button>
                  <button
                    onClick={() => resolveMutation.mutate({ id: rep.id, action: 'REMOVE_RESOURCE' })}
                    className="px-3 py-1.5 rounded-md font-semibold text-white"
                    style={{ backgroundColor: 'var(--hard)' }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search user by username or email..."
              className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
            />
          </div>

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
                  <th className="py-2.5 px-4 font-medium">User</th>
                  <th className="py-2.5 px-4 font-medium">Role</th>
                  <th className="py-2.5 px-4 font-medium hidden sm:table-cell">Institute</th>
                  <th className="py-2.5 px-4 font-medium text-right">Solves</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u: any, idx: number) => (
                  <tr
                    key={u.id}
                    style={{ backgroundColor: idx % 2 === 1 ? 'var(--bg-code)' : 'transparent' }}
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold">{u.username}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold font-mono" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                        {u.role}
                      </span>
                      {u.isBanned && (
                        <span className="ml-1.5 px-2 py-0.5 rounded text-[10px] font-semibold badge-hard">
                          Banned
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell" style={{ color: 'var(--text-secondary)' }}>
                      {u.institute || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">{u._count?.submissions || 0}</td>
                    <td className="py-3 px-4 text-right">
                      {u.role !== 'ADMIN' && (
                        u.isBanned ? (
                          <button
                            onClick={() => unbanMutation.mutate(u.id)}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold badge-easy"
                          >
                            Unban
                          </button>
                        ) : (
                          <button
                            onClick={() => banMutation.mutate(u.id)}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold badge-hard"
                          >
                            Ban
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'imports' && (
        <div className="np-surface rounded-lg divide-y text-xs" style={{ borderColor: 'var(--border-main)' }}>
          {(importRuns || []).length === 0 ? (
            <div className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No import runs recorded yet.
            </div>
          ) : (
            (importRuns || []).map((run: any) => (
              <div key={run.id} className="p-4 space-y-1" style={{ borderColor: 'var(--border-main)' }}>
                <div className="flex justify-between">
                  <span className="font-semibold">{run.kind}</span>
                  <span
                    className="font-semibold font-mono"
                    style={{ color: run.status === 'COMPLETED' ? 'var(--easy)' : 'var(--hard)' }}
                  >
                    {run.status}
                  </span>
                </div>
                <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {JSON.stringify(run.stats || {})}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {new Date(run.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
