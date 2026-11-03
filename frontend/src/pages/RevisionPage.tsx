import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  RefreshCw,
  Eye,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';

export const RevisionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [showAnswer, setShowAnswer] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Fetch due revisions
  const { data: dueItems, isLoading } = useQuery({
    queryKey: ['revisions-due'],
    queryFn: () => api.fetchWithAuth<any[]>('/revisions/due'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, rating }: { id: string; rating: 'again' | 'hard' | 'good' | 'easy' }) =>
      api.fetchWithAuth(`/revisions/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating }),
      }),
    onSuccess: () => {
      setShowAnswer(false);
      queryClient.invalidateQueries({ queryKey: ['revisions-due'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center font-mono text-cyan-400">
        &gt; Loading spaced repetition queue...
      </div>
    );
  }

  const items = dueItems || [];
  const currentItem = items[currentIndex];

  if (items.length === 0 || !currentItem) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4 font-mono">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-100">All Caught Up!</h2>
        <p className="text-xs text-slate-400">
          You have zero pending revisions due today. Great job maintaining your memory retention!
        </p>
        <div className="pt-4">
          <a
            href="/practice"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
          >
            <span>Solve New Problems</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  const title = currentItem.problem?.title || currentItem.topic?.title || 'Revision Item';
  const content = currentItem.problem?.statementMd || currentItem.topic?.contentMd || '';

  return (
    <div className="max-w-3xl mx-auto space-y-6 font-mono">
      {/* Header Bar */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <RefreshCw className="w-4 h-4 text-cyan-400" />
          <span>Spaced Repetition Review</span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 font-bold">
          {currentIndex + 1} of {items.length} Due
        </span>
      </div>

      {/* Flashcard Item Box */}
      <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-6 shadow-xl">
        <div className="space-y-2">
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-cyan-400">
            {currentItem.stage} • Interval: {currentItem.intervalDays} days
          </span>
          <h2 className="text-2xl font-bold text-slate-100">{title}</h2>
        </div>

        {/* Question / Prompt preview */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-sans text-slate-300 leading-relaxed max-h-80 overflow-y-auto">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {content}
          </ReactMarkdown>
        </div>

        {/* Answer Toggle */}
        {!showAnswer ? (
          <div className="text-center pt-2">
            <button
              onClick={() => setShowAnswer(true)}
              className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-xs border border-slate-700 transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Reveal Solution &amp; Recall Checklist</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 pt-4 border-t border-slate-800 animate-fadeIn">
            <div className="p-4 rounded-xl bg-slate-950/80 border border-cyan-500/30 text-xs font-mono space-y-2">
              <span className="text-cyan-400 font-bold uppercase tracking-wider text-[10px]">
                Active Recall Self-Evaluation:
              </span>
              <p className="text-slate-300">
                Did you recall the core invariant, edge cases, time complexity, and data structure choices?
              </p>
            </div>

            {/* 4-Choice Spaced Repetition Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <button
                onClick={() => reviewMutation.mutate({ id: currentItem.id, rating: 'again' })}
                disabled={reviewMutation.isPending}
                className="p-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold text-center transition-colors"
              >
                <div>Again</div>
                <div className="text-[10px] text-rose-400/80 font-normal mt-0.5">&lt; 1 day</div>
              </button>

              <button
                onClick={() => reviewMutation.mutate({ id: currentItem.id, rating: 'hard' })}
                disabled={reviewMutation.isPending}
                className="p-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold text-center transition-colors"
              >
                <div>Hard</div>
                <div className="text-[10px] text-amber-400/80 font-normal mt-0.5">3-5 days</div>
              </button>

              <button
                onClick={() => reviewMutation.mutate({ id: currentItem.id, rating: 'good' })}
                disabled={reviewMutation.isPending}
                className="p-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs font-semibold text-center transition-colors"
              >
                <div>Good</div>
                <div className="text-[10px] text-cyan-400/80 font-normal mt-0.5">7-21 days</div>
              </button>

              <button
                onClick={() => reviewMutation.mutate({ id: currentItem.id, rating: 'easy' })}
                disabled={reviewMutation.isPending}
                className="p-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold text-center transition-colors"
              >
                <div>Easy</div>
                <div className="text-[10px] text-emerald-400/80 font-normal mt-0.5">45 days</div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

