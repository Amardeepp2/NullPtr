import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  Share2,
  Upload,
  Search,
  ThumbsUp,
  ThumbsDown,
  Download,
  Eye,
  AlertCircle,
  Flag,
  Trash2,
  User,
  Tag as TagIcon,
  Flame,
  Sparkles,
  Trophy,
} from 'lucide-react';

export const KnestPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'trending' | 'search' | 'my-uploads'>('trending');
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [sortBy, setSortBy] = useState<'trending' | 'newest' | 'top'>('trending');

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [showAuthor, setShowAuthor] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Fetch Resources List / Search
  const { data: resourcesData, isLoading } = useQuery({
    queryKey: ['knest-resources', search, selectedTag, sortBy],
    queryFn: () => {
      const params = new URLSearchParams({
        sort: sortBy,
        limit: '12',
      });
      if (search) params.set('search', search);
      if (selectedTag) params.set('tag', selectedTag);
      return api.fetchWithAuth<any>(`/knest/resources?${params.toString()}`);
    },
  });

  // Fetch Top Contributors
  const { data: topContributors } = useQuery({
    queryKey: ['knest-top-contributors'],
    queryFn: () => api.fetchWithAuth<any[]>('/knest/top-contributors'),
  });

  // Fetch Recommended for user
  const { data: recommendedData } = useQuery({
    queryKey: ['knest-recommended'],
    queryFn: () => api.fetchWithAuth<any>('/knest/recommended'),
  });

  // Fetch My Uploads
  const { data: myUploads } = useQuery({
    queryKey: ['knest-my-uploads'],
    queryFn: () => api.fetchWithAuth<any[]>('/knest/my-uploads'),
    enabled: activeTab === 'my-uploads',
  });

  // Vote Mutation (Optimistic Update)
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

  // Report Mutation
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

  // Upload Mutation
  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error('File is required');
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', title);
      formData.append('description', description);
      formData.append('showAuthor', String(showAuthor));
      if (tags) formData.append('tags', tags);

      return api.fetchWithAuth('/knest/upload', {
        method: 'POST',
        body: formData,
      });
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

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.fetchWithAuth(`/knest/resources/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knest-my-uploads'] });
      queryClient.invalidateQueries({ queryKey: ['knest-resources'] });
    },
  });

  const handleReport = (id: string) => {
    const reason = prompt('Please enter the reason for reporting this resource (inappropriate, copyright, spam):');
    if (reason && reason.trim()) {
      reportMutation.mutate({ id, reason: reason.trim() });
    }
  };

  const resources = resourcesData?.items || [];
  const recommended = Array.isArray(recommendedData) ? recommendedData : recommendedData?.items || [];

  return (
    <div className="space-y-8 font-mono">
      {/* KNest Sub-Module Hero Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-[#141226] border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-800 text-purple-300 text-[10px] uppercase font-bold tracking-wider">
            <Share2 className="w-3 h-3" />
            <span>KNest Community Knowledge Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            Placement Materials &amp; Notes Hub
          </h1>
          <p className="text-xs text-slate-400">
            Share and discover verified lecture slides, cheat sheets, interview notes, and campus guides.
          </p>
        </div>

        <button
          onClick={() => setIsUploadOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-slate-100 font-bold text-xs shadow-lg shadow-purple-600/30 transition-all hover:scale-105 shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Material</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-xs">
        <button
          onClick={() => setActiveTab('trending')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-colors ${
            activeTab === 'trending'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Flame className="w-4 h-4 text-amber-500" />
          <span>Trending &amp; Recommended</span>
        </button>

        <button
          onClick={() => setActiveTab('search')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-colors ${
            activeTab === 'search'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Search className="w-4 h-4 text-cyan-400" />
          <span>Browse &amp; Search</span>
        </button>

        <button
          onClick={() => setActiveTab('my-uploads')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-colors ${
            activeTab === 'my-uploads'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Upload className="w-4 h-4 text-emerald-400" />
          <span>My Uploads</span>
        </button>
      </div>

      {/* Tab: Trending & Recommended Feed */}
      {activeTab === 'trending' && (
        <div className="space-y-8">
          {/* Top Contributors Leaderboard Strip */}
          {topContributors && topContributors.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Top Weekly Contributors (Last 7 Days)</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {topContributors.map((c: any, i: number) => (
                  <div
                    key={c.user?.id || i}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  >
                    <span className="font-bold text-amber-400">#{i + 1}</span>
                    <span className="text-slate-200 font-semibold">{c.user?.username || 'Anonymous'}</span>
                    <span className="text-[10px] text-purple-400 px-1.5 py-0.5 rounded bg-purple-950/60 border border-purple-800">
                      {c.resourceCount} uploads
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommended for You */}
          {recommended.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Recommended Based on Your Search Interests</span>
              </h3>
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

          {/* Trending Materials Feed */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Trending Community Materials</span>
            </h3>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-48 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
                ))}
              </div>
            ) : resources.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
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

      {/* Tab: Browse & Search */}
      {activeTab === 'search' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center gap-3 text-xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources, topics, or subjects..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden focus:border-purple-500"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 focus:outline-hidden"
            >
              <option value="trending">Sort: Trending</option>
              <option value="top">Sort: Highest Voted</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>

          {/* Results Grid */}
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

      {/* Tab: My Uploads */}
      {activeTab === 'my-uploads' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Your Uploaded Placement Notes</h3>
          {(myUploads || []).length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 text-xs">
              You haven't uploaded any notes yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(myUploads || []).map((res: any) => (
                <div
                  key={res.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 relative group"
                >
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-slate-100 text-sm">{res.title}</h4>
                    <button
                      onClick={() => deleteMutation.mutate(res.id)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors"
                      title="Delete Material"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{res.description}</p>
                  <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800">
                    <span>{res.views} views</span>
                    <span>{res._count?.downloads || 0} downloads</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Upload Material Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4 text-xs font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100">Share Placement Notes / PDF</h3>
              <button
                onClick={() => setIsUploadOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
                {uploadError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                uploadMutation.mutate();
              }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-slate-400">Material Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Operating Systems Final Review Sheet"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400">Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Comprehensive notes covering CPU scheduling, deadlocks, and virtual memory..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden focus:border-purple-500 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400">File Attachment (PDF, PPT, DOC, Image, ZIP - Max 15MB)</label>
                <input
                  type="file"
                  required
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400">Tags (comma separated)</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="OS, DBMS, Interview, CheatSheet"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="showAuthor"
                  checked={showAuthor}
                  onChange={(e) => setShowAuthor(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-purple-600 focus:ring-0"
                />
                <label htmlFor="showAuthor" className="text-slate-300 text-[11px]">
                  Display my username as author on this material
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadMutation.isPending || !selectedFile}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-slate-100 font-bold disabled:opacity-50"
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

// Reusable Resource Card Component
const ResourceCard: React.FC<{
  resource: any;
  onVote: (val: 'UP' | 'DOWN') => void;
  onReport: () => void;
}> = ({ resource, onVote, onReport }) => {
  return (
    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-4 shadow-lg group">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-800">
            {resource.fileType?.split('/')[1]?.toUpperCase() || 'FILE'}
          </span>
          <button
            onClick={onReport}
            className="text-slate-600 hover:text-rose-400 p-1"
            title="Report Inappropriate Material"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
        </div>

        <h4 className="font-bold text-slate-100 text-sm group-hover:text-purple-300 transition-colors">
          {resource.title}
        </h4>

        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
          {resource.description}
        </p>

        {/* Tags */}
        {resource.tags && resource.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {resource.tags.map((t: string) => (
              <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-400">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        {/* Voting */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onVote('UP')}
            className={`p-1.5 rounded-lg hover:bg-slate-800 ${
              resource.userVote === 'UP' ? 'text-emerald-400 bg-emerald-950/40' : ''
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
          </button>
          <span className="font-bold text-slate-200">{resource.netScore || 0}</span>
          <button
            onClick={() => onVote('DOWN')}
            className={`p-1.5 rounded-lg hover:bg-slate-800 ${
              resource.userVote === 'DOWN' ? 'text-rose-400 bg-rose-950/40' : ''
            }`}
          >
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Download Button */}
        <a
          href={`${import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'}/knest/download/${resource.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-slate-100 font-semibold transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download</span>
        </a>
      </div>
    </div>
  );
};

