import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RefreshCw, Eye, CheckCircle2, ArrowRight } from 'lucide-react';

export const RevisionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [showAnswer, setShowAnswer] = useState(false);
  const [currentIndex] = useState(0);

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
      <div className="h-80 flex items-center justify-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        Loading spaced repetition queue...
      </div>
    );
  }

  const items = dueItems || [];
  const currentItem = items[currentIndex];

  if (items.length === 0 || !currentItem) {
    return (
      <div className="max-w-lg mx-auto my-16 np-surface rounded-lg p-8 text-center space-y-4">
        <div
          className="w-14 h-14 mx-auto rounded-full flex items-center justify-center"
          style={{ backgroundColor: 'var(--easy-soft)', color: 'var(--easy)' }}
        >
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold">All caught up</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          You have no pending revisions due today. Keep solving problems to build your review queue.
        </p>
        <div className="pt-2">
          <Link
            to="/practice"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs np-btn-primary"
          >
            <span>Browse Problemset</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const title = currentItem.problem?.title || currentItem.topic?.title || 'Revision Item';
  const content = currentItem.problem?.statementMd || currentItem.topic?.contentMd || '';

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header Bar */}
      <div className="np-surface rounded-lg px-4 py-3 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 font-semibold">
          <RefreshCw className="w-4 h-4" style={{ color: 'var(--brand-text)' }} />
          <span>Spaced Repetition Review</span>
        </div>
        <span
          className="px-2.5 py-1 rounded-full font-mono font-semibold"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            color: 'var(--accent-amber)',
          }}
        >
          {currentIndex + 1} / {items.length} due
        </span>
      </div>

      {/* Flashcard */}
      <div className="np-surface rounded-lg p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span
              className="px-2 py-0.5 rounded font-semibold uppercase"
              style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand-text)' }}
            >
              {currentItem.stage}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Interval: {currentItem.intervalDays} days
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        </div>

        <div
          className="p-4 rounded-md border np-markdown np-markdown-sm max-h-96 overflow-y-auto"
          style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-main)' }}
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {content}
          </ReactMarkdown>
        </div>

        {!showAnswer ? (
          <div className="text-center pt-1">
            <button
              onClick={() => setShowAnswer(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm np-btn-secondary"
            >
              <Eye className="w-4 h-4" />
              <span>Reveal Recall Checklist</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 pt-5 border-t" style={{ borderColor: 'var(--border-main)' }}>
            <div
              className="p-4 rounded-md border-l-2 text-xs space-y-1"
              style={{
                backgroundColor: 'var(--brand-soft)',
                borderColor: 'var(--brand)',
              }}
            >
              <div className="font-semibold uppercase tracking-wide text-[11px]" style={{ color: 'var(--brand-text)' }}>
                Active Recall Check
              </div>
              <p style={{ color: 'var(--text-primary)' }}>
                Did you recall the core invariant, edge cases, time/space complexity, and data structure choice?
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { key: 'again', label: 'Again', sub: '< 1 day', color: 'var(--hard)', bg: 'var(--hard-soft)' },
                { key: 'hard', label: 'Hard', sub: '3–5 days', color: 'var(--medium)', bg: 'var(--medium-soft)' },
                { key: 'good', label: 'Good', sub: '7–21 days', color: 'var(--accent-blue)', bg: 'var(--accent-blue-soft)' },
                { key: 'easy', label: 'Easy', sub: '45 days', color: 'var(--easy)', bg: 'var(--easy-soft)' },
              ].map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => reviewMutation.mutate({ id: currentItem.id, rating: btn.key as any })}
                  disabled={reviewMutation.isPending}
                  className="p-3 rounded-md border text-center transition-opacity hover:opacity-85 disabled:opacity-50"
                  style={{
                    backgroundColor: btn.bg,
                    borderColor: btn.color,
                    color: btn.color,
                  }}
                >
                  <div className="text-sm font-bold">{btn.label}</div>
                  <div className="text-[11px] font-mono mt-0.5 opacity-80">{btn.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
