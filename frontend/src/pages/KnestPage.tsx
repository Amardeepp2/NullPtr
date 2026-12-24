import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, API_BASE } from '../lib/api';
import {
  Share2,
  Upload,
  Search,
  ThumbsUp,
  ThumbsDown,
  Download,
  Flag,
  Trash2,
  Flame,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';

export const KnestPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'trending' | 'search' | 'my-uploads'>('trending');
  const [search, setSearch] = useState('');
  const [selectedTag] = useState('');
  const [sortBy, setSortBy] = useState<'trending' | 'newest' | 'top'>('trending');

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [showAuthor, setShowAuthor] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: resourcesData, isLoading } = useQuery({
    queryKey: ['knest-resources', search, selectedTag, sortBy],
    queryFn: () => {
      const params = new URLSearchParams({ sort: sortBy, limit: '12' });
      if (search) params.set('search', search);
      if (selectedTag) params.set('tag', selectedTag);
      return api.fetchWithAuth<any>(`/knest/resources?${params.toString()}`);
    },
  });

  const { data: topContributors } = useQuery({
    queryKey: ['knest-top-contributors'],
    queryFn: () => api.fetchWithAuth<any[]>('/knest/top-contributors'),
  });

  const { data: recommendedData } = useQuery({
    queryKey: ['knest-recommended'],
    queryFn: () => api.fetchWithAuth<any>('/knest/recommended'),
  });

  const { data: myUploads } = useQuery({
    queryKey: ['knest-my-uploads'],
    queryFn: () => api.fetchWithAuth<any[]>('/knest/my-uploads'),
    enabled: activeTab === 'my-uploads',
  });

  const voteMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: 'UP' | 'DOWN' }) =>
      api.fetchWithAuth(`/knest/resources/${id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ value }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knest-resources'] });
    },
  });

  const reportMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.fetchWithAuth(`/knest/resources/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      alert('Report submitted for moderator review.');
      queryClient.invalidateQueries({ queryKey: ['knest-resources'] });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error('File is required');
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', title);
      formData.append('description', description);
      formData.append('showAuthor', String(showAuthor));
      if (tags) formData.append('tags', tags);
      return api.fetchWithAuth('/knest/upload', { method: 'POST', body: formData });
    },
    onSuccess: () => {
      setIsUploadOpen(false);
      setTitle('');
      setDescription('');
      setTags('');
      setSelectedFile(null);
      setUploadError(null);
      queryClient.invalidateQueries({ queryKey: ['knest-resources'] });
    },
    onError: (err: any) => {
      setUploadError(err.message || 'Upload failed');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.fetchWithAuth(`/knest/resources/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knest-my-uploads'] });
      queryClient.invalidateQueries({ queryKey: ['knest-resources'] });
    },
  });

  const handleReport = (id: string) => {
    const reason = prompt('Reason for reporting this resource (inappropriate, copyright, spam):');
    if (reason && reason.trim()) {
      reportMutation.mutate({ id, reason: reason.trim() });
    }
  };

  const resources = resourcesData?.items || [];
  const recommended = Array.isArray(recommendedData) ? recommendedData : recommendedData?.items || [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="np-surface rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--brand-text)' }}>
            <Share2 className="w-3.5 h-3.5" />
            <span>KNest Community Library</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Study Materials &amp; Notes</h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Discover and share lecture notes, cheat sheets, PDFs, and placement interview guides.
          </p>
        </div>

        <button
          onClick={() => setIsUploadOpen(true)}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs np-btn-primary"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Material</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b text-xs" style={{ borderColor: 'var(--border-main)' }}>
        {[
          { key: 'trending', label: 'Trending & Recommended', icon: Flame },
          { key: 'search', label: 'Browse & Search', icon: Search },
          { key: 'my-uploads', label: 'My Uploads', icon: Upload },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className="relative flex items-center gap-1.5 px-4 py-2.5 font-medium transition-colors"
              style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {active && (
                <span
                  className="absolute bottom-0 left-2 right-2 h-[2px] rounded-t"
                  style={{ backgroundColor: 'var(--brand)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'trending' && (
        <div className="space-y-6">
          {topContributors && topContributors.length > 0 && (
            <div className="np-surface rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Trophy className="w-4 h-4" style={{ color: 'var(--accent-amber)' }} />
                <span>Top Contributors (Last 7 Days)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {topContributors.map((c: any, i: number) => (
                  <div
                    key={c.user?.id || i}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs"
                    style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-main)' }}
                  >
                    <span className="font-mono font-bold" style={{ color: 'var(--accent-amber)' }}>#{i + 1}</span>
                    <span className="font-semibold">{c.user?.username || 'Anonymous'}</span>
                    <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {c.resourceCount} uploads
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recommended.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} />
                <span>Recommended for You</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommended.slice(0, 3).map((res: any) => (
                  <ResourceCard
                    key={res.id}
                    resource={res}
                    onVote={(val) => voteMutation.mutate({ id: res.id, value: val })}
                    onReport={() => handleReport(res.id)}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <Flame className="w-4 h-4" style={{ color: 'var(--accent-amber)' }} />
              <span>Trending Materials</span>
            </h2>
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-44 rounded-lg np-surface animate-pulse" />
                ))}
              </div>
            ) : resources.length === 0 ? (
              <div className="np-surface rounded-lg p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No materials uploaded yet. Be the first to share notes!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {resources.map((res: any) => (
                  <ResourceCard
                    key={res.id}
                    resource={res}
                    onVote={(val) => voteMutation.mutate({ id: res.id, value: val })}
                    onReport={() => handleReport(res.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'search' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes, topics, subjects..."
                className="w-full pl-9 pr-3 py-2 rounded-md np-input text-sm"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-md np-input text-xs font-medium"
            >
              <option value="trending">Sort: Trending</option>
              <option value="top">Sort: Highest Voted</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resources.map((res: any) => (
              <ResourceCard
                key={res.id}
                resource={res}
                onVote={(val) => voteMutation.mutate({ id: res.id, value: val })}
                onReport={() => handleReport(res.id)}
              />
            ))}
          </div>
        </div>
      )}

      {activeTab === 'my-uploads' && (
        <div className="space-y-3">
          {(myUploads || []).length === 0 ? (
            <div className="np-surface rounded-lg p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              You haven't uploaded any study materials yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(myUploads || []).map((res: any) => (
                <div key={res.id} className="np-surface rounded-lg p-5 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-semibold text-sm">{res.title}</h4>
                    <button
                      onClick={() => deleteMutation.mutate(res.id)}
                      className="p-1.5 rounded hover:bg-[var(--bg-elevated)]"
                      style={{ color: 'var(--hard)' }}
                      title="Delete material"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {res.description}
                  </p>
                  <div
                    className="flex justify-between text-[11px] font-mono pt-3 border-t"
                    style={{ borderColor: 'var(--border-main)', color: 'var(--text-muted)' }}
                  >
                    <span>{res.views} views</span>
                    <span>{res._count?.downloads || 0} downloads</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg np-surface rounded-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-main)' }}>
              <h3 className="text-sm font-bold">Upload Study Material</h3>
              <button onClick={() => setIsUploadOpen(false)} style={{ color: 'var(--text-secondary)' }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div
                className="p-3 rounded-md border text-xs"
                style={{ backgroundColor: 'var(--hard-soft)', borderColor: 'var(--hard)', color: 'var(--hard)' }}
              >
                {uploadError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                uploadMutation.mutate();
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="space-y-1">
                <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Operating Systems Final Review Sheet"
                  className="w-full px-3 py-2 rounded-md np-input text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Covers CPU scheduling, deadlocks, and virtual memory..."
                  className="w-full px-3 py-2 rounded-md np-input text-sm resize-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                  File (PDF, PPT, DOC, Image, ZIP — max 15MB)
                </label>
                <input
                  type="file"
                  required
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full p-2 rounded-md np-input text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="OS, DBMS, Interview"
                  className="w-full px-3 py-2 rounded-md np-input text-sm"
                />
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={showAuthor}
                  onChange={(e) => setShowAuthor(e.target.checked)}
                />
                <span>Display my username as author</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsUploadOpen(false)} className="px-4 py-2 rounded-md np-btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadMutation.isPending || !selectedFile}
                  className="px-5 py-2 rounded-md np-btn-primary disabled:opacity-50"
                >
                  {uploadMutation.isPending ? 'Uploading...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const ResourceCard: React.FC<{
  resource: any;
  onVote: (val: 'UP' | 'DOWN') => void;
  onReport: () => void;
}> = ({ resource, onVote, onReport }) => {
  return (
    <div className="np-surface rounded-lg p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--brand)]">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span
            className="text-[10px] font-bold font-mono px-2 py-0.5 rounded uppercase"
            style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue)' }}
          >
            {resource.fileType?.split('/')[1]?.toUpperCase() || 'FILE'}
          </span>
          <button
            onClick={onReport}
            className="p-1 hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
            title="Report material"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
        </div>

        <h4 className="font-semibold text-[15px] leading-snug">{resource.title}</h4>
        <p className="text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {resource.description}
        </p>

        {resource.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {resource.tags.map((t: string) => (
              <span
                key={t}
                className="text-[11px] px-2 py-0.5 rounded"
                style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className="pt-3 border-t flex items-center justify-between text-xs"
        style={{ borderColor: 'var(--border-main)' }}
      >
        <div className="flex items-center gap-1">
          <button
            onClick={() => onVote('UP')}
            className="p-1.5 rounded hover:bg-[var(--bg-elevated)]"
            style={{ color: resource.userVote === 'UP' ? 'var(--easy)' : 'var(--text-secondary)' }}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono font-bold min-w-[1.25rem] text-center">{resource.netScore || 0}</span>
          <button
            onClick={() => onVote('DOWN')}
            className="p-1.5 rounded hover:bg-[var(--bg-elevated)]"
            style={{ color: resource.userVote === 'DOWN' ? 'var(--hard)' : 'var(--text-secondary)' }}
          >
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <a
          href={`${API_BASE}/knest/download/${resource.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold"
          style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download</span>
        </a>
      </div>
    </div>
  );
};
