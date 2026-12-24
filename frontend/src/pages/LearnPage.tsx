import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  Check,
  ArrowRight,
} from 'lucide-react';

export const LearnPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedTrackSlug, setSelectedTrackSlug] = useState('dsa');
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string | null>(null);

  const { data: tracks } = useQuery({
    queryKey: ['tracks'],
    queryFn: () => api.fetchWithAuth<any[]>('/tracks'),
  });

  const { data: trackTree, isLoading: isTreeLoading } = useQuery({
    queryKey: ['track-tree', selectedTrackSlug],
    queryFn: () => api.fetchWithAuth<any>(`/tracks/${selectedTrackSlug}`),
  });

  const activeSlug = selectedTopicSlug || trackTree?.subjects?.[0]?.topics?.[0]?.slug;
  const { data: topicData, isLoading: isTopicLoading } = useQuery({
    queryKey: ['topic', activeSlug],
    queryFn: () => api.fetchWithAuth<any>(`/topics/${activeSlug}`),
    enabled: !!activeSlug,
  });

  const completeMutation = useMutation({
    mutationFn: (topicId: string) =>
      api.fetchWithAuth(`/topics/${topicId}/complete`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['track-tree', selectedTrackSlug] });
      queryClient.invalidateQueries({ queryKey: ['topic', activeSlug] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  const trackList = tracks || [
    { slug: 'dsa', title: 'Data Structures & Algorithms' },
    { slug: 'cs-core', title: 'Computer Science Fundamentals' },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Track Tabs (GeeksforGeeks Style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-main)' }}>
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" style={{ color: 'var(--brand-text)' }} />
          <h1 className="text-xl font-bold tracking-tight">Learn &amp; Tutorials</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {trackList.map((track: any) => {
            const active = selectedTrackSlug === track.slug;
            return (
              <button
                key={track.slug}
                onClick={() => {
                  setSelectedTrackSlug(track.slug);
                  setSelectedTopicSlug(null);
                }}
                className={
                  active
                    ? 'px-3.5 py-1.5 rounded-md text-xs np-btn-primary'
                    : 'px-3.5 py-1.5 rounded-md text-xs np-btn-secondary'
                }
              >
                {track.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Compact Sticky Curriculum Tree */}
        <aside className="lg:col-span-3 np-surface rounded-lg overflow-hidden lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100vh-5.5rem)] flex flex-col">
          <div
            className="px-4 py-3 border-b text-xs font-semibold uppercase tracking-wide shrink-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-main)',
              color: 'var(--text-secondary)',
            }}
          >
            Topics
          </div>

          <div className="p-2.5 overflow-y-auto space-y-4 text-xs">
            {isTreeLoading ? (
              <div className="space-y-2 animate-pulse p-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-8 rounded" style={{ backgroundColor: 'var(--bg-elevated)' }} />
                ))}
              </div>
            ) : (
              trackTree?.subjects?.map((sub: any) => (
                <div key={sub.id} className="space-y-1">
                  <div
                    className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {sub.title}
                  </div>
                  <div className="space-y-0.5">
                    {sub.topics?.map((top: any) => {
                      const isSelected = activeSlug === top.slug;
                      return (
                        <button
                          key={top.id}
                          onClick={() => setSelectedTopicSlug(top.slug)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left transition-colors border-l-2"
                          style={{
                            backgroundColor: isSelected ? 'var(--brand-soft)' : 'transparent',
                            borderColor: isSelected ? 'var(--brand)' : 'transparent',
                            color: isSelected ? 'var(--brand-text)' : 'var(--text-secondary)',
                            fontWeight: isSelected ? 600 : 500,
                          }}
                        >
                          <span className="truncate">{top.title}</span>
                          {top.completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--easy)' }} />
                          ) : (
                            <Circle className="w-3.5 h-3.5 shrink-0 opacity-40" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Right: Readable Article Card */}
        <article className="lg:col-span-9 np-surface rounded-lg overflow-hidden">
          {isTopicLoading ? (
            <div className="p-8 space-y-4 animate-pulse">
              <div className="h-7 w-2/3 rounded" style={{ backgroundColor: 'var(--bg-elevated)' }} />
              <div className="h-4 w-full rounded" style={{ backgroundColor: 'var(--bg-elevated)' }} />
              <div className="h-4 w-5/6 rounded" style={{ backgroundColor: 'var(--bg-elevated)' }} />
              <div className="h-48 w-full rounded mt-6" style={{ backgroundColor: 'var(--bg-elevated)' }} />
            </div>
          ) : topicData ? (
            <div className="p-6 sm:p-8 space-y-6">
              {/* Article Header */}
              <div
                className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-5"
                style={{ borderColor: 'var(--border-main)' }}
              >
                <div className="space-y-2">
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wide"
                    style={{
                      backgroundColor: 'var(--brand-soft)',
                      color: 'var(--brand-text)',
                    }}
                  >
                    {topicData.subject?.title}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {topicData.title}
                  </h2>
                </div>

                <button
                  onClick={() => completeMutation.mutate(topicData.id)}
                  disabled={completeMutation.isPending}
                  className={
                    topicData.completed
                      ? 'shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold transition-colors border'
                      : 'shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs np-btn-primary'
                  }
                  style={
                    topicData.completed
                      ? {
                          backgroundColor: 'var(--easy-soft)',
                          borderColor: 'var(--easy)',
                          color: 'var(--easy)',
                        }
                      : undefined
                  }
                >
                  <Check className="w-4 h-4" />
                  <span>{topicData.completed ? 'Completed' : 'Mark as Complete'}</span>
                </button>
              </div>

              {/* Article Body */}
              <div className="np-markdown max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {topicData.contentMd}
                </ReactMarkdown>
              </div>

              {/* Related Practice Problems */}
              {topicData.problems && topicData.problems.length > 0 && (
                <div
                  className="pt-6 border-t space-y-3"
                  style={{ borderColor: 'var(--border-main)' }}
                >
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Code2 className="w-4 h-4" style={{ color: 'var(--brand-text)' }} />
                    <span>Practice Problems for this Topic</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {topicData.problems.map((p: any) => (
                      <Link
                        key={p.id}
                        to={`/practice/${p.slug}`}
                        className="flex items-center justify-between gap-2 p-3.5 rounded-md border transition-colors hover:border-[var(--brand)]"
                        style={{
                          backgroundColor: 'var(--bg-code)',
                          borderColor: 'var(--border-main)',
                        }}
                      >
                        <span className="text-sm font-medium truncate">{p.title}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              p.difficulty === 'EASY'
                                ? 'badge-easy'
                                : p.difficulty === 'MEDIUM'
                                ? 'badge-medium'
                                : 'badge-hard'
                            }`}
                          >
                            {p.difficulty === 'EASY' ? 'Easy' : p.difficulty === 'MEDIUM' ? 'Medium' : 'Hard'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-16 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Select a topic from the sidebar to begin reading.
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
