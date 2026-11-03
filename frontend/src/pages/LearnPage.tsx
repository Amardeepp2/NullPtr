import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ChevronRight,
  Code2,
  Sparkles,
  ArrowRight,
  Check,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const LearnPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedTrackSlug, setSelectedTrackSlug] = useState('dsa');
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string | null>(null);

  // Fetch Tracks list
  const { data: tracks } = useQuery({
    queryKey: ['tracks'],
    queryFn: () => api.fetchWithAuth<any[]>('/tracks'),
  });

  // Fetch Track Tree
  const { data: trackTree, isLoading: isTreeLoading } = useQuery({
    queryKey: ['track-tree', selectedTrackSlug],
    queryFn: () => api.fetchWithAuth<any>(`/tracks/${selectedTrackSlug}`),
  });

  // Fetch active topic content
  const activeSlug = selectedTopicSlug || trackTree?.subjects?.[0]?.topics?.[0]?.slug;
  const { data: topicData, isLoading: isTopicLoading } = useQuery({
    queryKey: ['topic', activeSlug],
    queryFn: () => api.fetchWithAuth<any>(`/topics/${activeSlug}`),
    enabled: !!activeSlug,
  });

  // Toggle Completion Mutation
  const completeMutation = useMutation({
    mutationFn: (topicId: string) =>
      api.fetchWithAuth(`/topics/${topicId}/complete`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['track-tree', selectedTrackSlug] });
      queryClient.invalidateQueries({ queryKey: ['topic', activeSlug] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  return (
    <div className="space-y-6">
      {/* Track Selector Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
        {(tracks || [
          { slug: 'dsa', title: 'Data Structures & Algorithms' },
          { slug: 'cs-core', title: 'Computer Science Fundamentals' },
        ]).map((track: any) => (
          <button
            key={track.slug}
            onClick={() => {
              setSelectedTrackSlug(track.slug);
              setSelectedTopicSlug(null);
            }}
            className={`px-4 py-2 rounded-xl font-mono text-xs font-semibold transition-all ${
              selectedTrackSlug === track.slug
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            {track.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Subjects & Topics Accordion / Tree */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span>Curriculum Tree</span>
            </h3>

            {isTreeLoading ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 rounded-xl bg-slate-800/40" />
                ))}
              </div>
            ) : (
              <div className="space-y-4 font-mono text-xs">
                {trackTree?.subjects?.map((sub: any) => (
                  <div key={sub.id} className="space-y-1.5">
                    <div className="text-slate-300 font-semibold px-2 py-1 text-[11px] uppercase tracking-wider text-cyan-400/90">
                      {sub.title}
                    </div>

                    <div className="space-y-1 pl-2 border-l border-slate-800">
                      {sub.topics?.map((top: any) => {
                        const isSelected = activeSlug === top.slug;
                        return (
                          <button
                            key={top.id}
                            onClick={() => setSelectedTopicSlug(top.slug)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors ${
                              isSelected
                                ? 'bg-cyan-500/15 text-cyan-300 font-semibold border border-cyan-500/30'
                                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                            }`}
                          >
                            <span className="truncate pr-2">{top.title}</span>
                            {top.completed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Topic Markdown Reader & Interactive Controls */}
        <div className="lg:col-span-8 space-y-6">
          {isTopicLoading ? (
            <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 h-96 animate-pulse" />
          ) : topicData ? (
            <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-cyan-400">
                    {topicData.subject?.title}
                  </span>
                  <h2 className="text-2xl font-bold font-mono text-slate-100 mt-2">
                    {topicData.title}
                  </h2>
                </div>

                <button
                  onClick={() => completeMutation.mutate(topicData.id)}
                  disabled={completeMutation.isPending}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-xs font-semibold transition-all ${
                    topicData.completed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{topicData.completed ? 'Completed ✓' : 'Mark Complete'}</span>
                </button>
              </div>

              {/* Markdown Content */}
              <div className="prose prose-invert prose-slate max-w-none text-sm leading-relaxed prose-headings:font-mono prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {topicData.contentMd}
                </ReactMarkdown>
              </div>

              {/* Related Practice Problems */}
              {topicData.problems && topicData.problems.length > 0 && (
                <div className="pt-6 border-t border-slate-800 space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2 uppercase tracking-wider">
                    <Code2 className="w-4 h-4 text-cyan-400" />
                    <span>Practice Problems for this Topic</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {topicData.problems.map((p: any) => (
                      <Link
                        key={p.id}
                        to={`/practice/${p.slug}`}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/40 transition-colors group"
                      >
                        <span className="text-xs text-slate-200 group-hover:text-cyan-400 font-medium">
                          {p.title}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            p.difficulty === 'EASY'
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                              : p.difficulty === 'MEDIUM'
                              ? 'bg-amber-950/60 text-amber-400 border border-amber-800/40'
                              : 'bg-rose-950/60 text-rose-400 border border-rose-800/40'
                          }`}
                        >
                          {p.difficulty}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 font-mono text-xs">
              Select a topic from the curriculum tree to begin reading.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

