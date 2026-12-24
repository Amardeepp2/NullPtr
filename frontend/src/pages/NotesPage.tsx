import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FileText, Plus, Search, Trash2, Save } from 'lucide-react';

export const NotesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [bodyMd, setBodyMd] = useState('');

  const { data: notes, isLoading } = useQuery({
    queryKey: ['notes', search],
    queryFn: () => {
      const url = search ? `/notes?search=${encodeURIComponent(search)}` : '/notes';
      return api.fetchWithAuth<any[]>(url);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (selectedNoteId) {
        return api.fetchWithAuth(`/notes/${selectedNoteId}`, {
          method: 'PATCH',
          body: JSON.stringify({ title, bodyMd }),
        });
      }
      return api.fetchWithAuth('/notes', {
        method: 'POST',
        body: JSON.stringify({ title, bodyMd }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.fetchWithAuth(`/notes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setSelectedNoteId(null);
      setTitle('');
      setBodyMd('');
      queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });

  const handleSelectNote = (n: any) => {
    setSelectedNoteId(n.id);
    setTitle(n.title);
    setBodyMd(n.bodyMd);
  };

  const handleNewNote = () => {
    setSelectedNoteId(null);
    setTitle('');
    setBodyMd('');
  };

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5" style={{ color: 'var(--brand-text)' }} />
            <span>Personal Notes</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Write Markdown notes, interview checklists, and code snippets.
          </p>
        </div>

        <button
          onClick={handleNewNote}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs np-btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
        {/* Left: Notes List */}
        <div className="lg:col-span-3 np-surface rounded-lg flex flex-col min-h-0 overflow-hidden">
          <div className="p-2.5 border-b" style={{ borderColor: 'var(--border-main)' }}>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="w-full pl-8 pr-3 py-1.5 rounded-md np-input text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {isLoading ? (
              <div className="p-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>Loading...</div>
            ) : (notes || []).length === 0 ? (
              <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No notes yet. Click New Note to start.
              </div>
            ) : (
              (notes || []).map((note: any) => {
                const active = selectedNoteId === note.id;
                return (
                  <button
                    key={note.id}
                    onClick={() => handleSelectNote(note)}
                    className="w-full p-3 rounded-md text-left space-y-0.5 border-l-2 transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--brand-soft)' : 'transparent',
                      borderColor: active ? 'var(--brand)' : 'transparent',
                    }}
                  >
                    <div
                      className="text-xs font-semibold truncate"
                      style={{ color: active ? 'var(--brand-text)' : 'var(--text-primary)' }}
                    >
                      {note.title || 'Untitled Note'}
                    </div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {note.bodyMd}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Editor + Live Preview */}
        <div className="lg:col-span-9 np-surface rounded-lg flex flex-col min-h-0 overflow-hidden">
          <div
            className="px-4 py-2.5 border-b flex items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-main)' }}
          >
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className="flex-1 bg-transparent border-0 text-sm font-semibold focus:outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
            <div className="flex items-center gap-2">
              {selectedNoteId && (
                <button
                  onClick={() => deleteMutation.mutate(selectedNoteId)}
                  disabled={deleteMutation.isPending}
                  className="p-1.5 rounded hover:opacity-80"
                  style={{ color: 'var(--hard)' }}
                  title="Delete note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || !title.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs np-btn-primary disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saveMutation.isPending ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-0">
            <textarea
              value={bodyMd}
              onChange={(e) => setBodyMd(e.target.value)}
              placeholder="Write Markdown here..."
              className="w-full h-full p-4 resize-none focus:outline-none font-mono text-xs leading-relaxed border-b md:border-b-0 md:border-r"
              style={{
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-main)',
                color: 'var(--text-primary)',
              }}
            />
            <div className="p-4 overflow-y-auto np-markdown np-markdown-sm">
              {bodyMd ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {bodyMd}
                </ReactMarkdown>
              ) : (
                <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
                  Preview will appear here...
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
