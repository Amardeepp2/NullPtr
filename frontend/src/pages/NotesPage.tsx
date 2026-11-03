import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  FileText,
  Plus,
  Search,
  Trash2,
  Save,
  Clock,
  Sparkles,
} from 'lucide-react';

export const NotesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [bodyMd, setBodyMd] = useState('');

  // Fetch all notes
  const { data: notes, isLoading } = useQuery({
    queryKey: ['notes', search],
    queryFn: () => {
      const url = search ? `/notes?search=${encodeURIComponent(search)}` : '/notes';
      return api.fetchWithAuth<any[]>(url);
    },
  });

  // Save / Update Note Mutation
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

  // Delete Note Mutation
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
    <div className="h-[calc(100vh-7rem)] flex flex-col space-y-4 font-mono">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-6 h-6 text-cyan-400" />
            <span>Personal Engineering Notes</span>
          </h1>
          <p className="text-xs text-slate-400">
            Write persistent markdown notes and code snippets attached to problems and topics.
          </p>
        </div>

        <button
          onClick={handleNewNote}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* Main Split Interface */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden">
        {/* Left: Notes Sidebar List */}
        <div className="lg:col-span-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col overflow-hidden">
          {/* Search bar */}
          <div className="p-3 border-b border-slate-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your notes..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-hidden"
              />
            </div>
          </div>

          {/* List items */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5 text-xs">
            {isLoading ? (
              <div className="p-4 text-center text-slate-500">Loading notes...</div>
            ) : (notes || []).length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-[11px]">
                No notes found. Create your first note!
              </div>
            ) : (
              (notes || []).map((note: any) => (
                <button
                  key={note.id}
                  onClick={() => handleSelectNote(note)}
                  className={`w-full p-3 rounded-lg text-left transition-colors space-y-1 ${
                    selectedNoteId === note.id
                      ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300'
                      : 'hover:bg-slate-800/40 text-slate-300'
                  }`}
                >
                  <div className="font-bold truncate">{note.title || 'Untitled Note'}</div>
                  <div className="text-[10px] text-slate-500 truncate">{note.bodyMd}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: Markdown Editor + Live Preview */}
        <div className="lg:col-span-8 rounded-xl bg-slate-900 border border-slate-800 flex flex-col overflow-hidden">
          {/* Editor Header */}
          <div className="p-3 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/60">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note Title..."
              className="flex-1 bg-transparent border-0 text-sm font-bold text-slate-100 focus:outline-hidden"
            />

            <div className="flex items-center gap-2">
              {selectedNoteId && (
                <button
                  onClick={() => deleteMutation.mutate(selectedNoteId)}
                  disabled={deleteMutation.isPending}
                  className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors"
                  title="Delete Note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || !title.trim()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saveMutation.isPending ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>

          {/* Split Editor and Preview */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800 overflow-hidden text-xs">
            {/* Markdown Input */}
            <textarea
              value={bodyMd}
              onChange={(e) => setBodyMd(e.target.value)}
              placeholder="Write Markdown notes here..."
              className="w-full h-full p-4 bg-slate-950/30 text-slate-200 resize-none focus:outline-hidden font-mono leading-relaxed"
            />

            {/* Markdown Preview */}
            <div className="p-4 overflow-y-auto prose prose-invert prose-slate max-w-none text-xs leading-relaxed font-sans">
              {bodyMd ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {bodyMd}
                </ReactMarkdown>
              ) : (
                <p className="text-slate-600 font-mono text-xs italic">
                  Markdown preview will render here...
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

