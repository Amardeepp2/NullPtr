import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Play,
  Send,
  FileText,
  History,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Code2,
  Maximize2,
  ArrowLeft,
  Sparkles,
  Save,
} from 'lucide-react';

const STARTER_TEMPLATES: Record<string, string> = {
  cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Read input from standard input\n    int n;\n    if (cin >> n) {\n        // Your algorithm here\n    }\n    return 0;\n}`,
  python: `import sys\n\ndef solve():\n    lines = sys.stdin.read().split()\n    if not lines:\n        return\n    # Your algorithm here\n\nif __name__ == '__main__':\n    solve()`,
  java: `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        if (scanner.hasNextInt()) {\n            int n = scanner.nextInt();\n            // Your algorithm here\n        }\n    }\n}`,
  javascript: `const fs = require('fs');\n\nfunction main() {\n    const input = fs.readFileSync(0, 'utf-8').trim();\n    if (!input) return;\n    // Your algorithm here\n}\n\nmain();`,
  c: `#include <stdio.h>\n\nint main() {\n    int n;\n    if (scanf("%d", &n) == 1) {\n        // Your algorithm here\n    }\n    return 0;\n}`,
};

export const ProblemWorkspacePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();

  const [language, setLanguage] = useState<'cpp' | 'python' | 'java' | 'javascript' | 'c'>('python');
  const [sourceCode, setSourceCode] = useState(STARTER_TEMPLATES['python']);
  const [activeTab, setActiveTab] = useState<'statement' | 'notes' | 'submissions'>('statement');
  const [noteBody, setNoteBody] = useState('');

  // Console state
  const [activeTestIndex, setActiveTestIndex] = useState(0);
  const [runResult, setRunResult] = useState<any>(null);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [consoleOpen, setConsoleOpen] = useState(true);

  // Fetch problem details
  const { data: problem, isLoading } = useQuery({
    queryKey: ['problem', slug],
    queryFn: async () => {
      const p = await api.fetchWithAuth<any>(`/problems/${slug}`);
      if (p.userNote) {
        setNoteBody(p.userNote.bodyMd || '');
      }
      return p;
    },
    enabled: !!slug,
  });

  // Fetch user's submission history when Submissions tab is active
  const { data: submissions, isLoading: isSubmissionsLoading } = useQuery({
    queryKey: ['problem-submissions', problem?.id],
    queryFn: () => api.fetchWithAuth<any[]>(`/problems/${problem.id}/submissions`),
    enabled: !!problem?.id && activeTab === 'submissions',
  });

  // Run Code Mutation
  const runMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth<any>(`/problems/${problem.id}/run`, {
        method: 'POST',
        body: JSON.stringify({ language, sourceCode }),
      }),
    onSuccess: (data) => {
      setExecError(null);
      setRunResult(data);
      setSubmissionResult(null);
      setConsoleOpen(true);
    },
    onError: (err: any) => {
      setRunResult(null);
      setSubmissionResult(null);
      setExecError(err.message || 'Failed to execute code');
      setConsoleOpen(true);
    },
  });

  // Submit Code Mutation
  const submitMutation = useMutation({
    mutationFn: () =>
      api.fetchWithAuth<any>(`/problems/${problem.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ language, sourceCode }),
      }),
    onSuccess: (data) => {
      setExecError(null);
      setSubmissionResult(data);
      setRunResult(null);
      setConsoleOpen(true);
      queryClient.invalidateQueries({ queryKey: ['problem', slug] });
      queryClient.invalidateQueries({ queryKey: ['problem-submissions', problem.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (err: any) => {
      setRunResult(null);
      setSubmissionResult(null);
      setExecError(err.message || 'Failed to submit code');
      setConsoleOpen(true);
    },
  });

  // Save Note Mutation (update existing note instead of duplicating)
  const noteMutation = useMutation({
    mutationFn: () => {
      if (problem.userNote?.id) {
        return api.fetchWithAuth(`/notes/${problem.userNote.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: problem.userNote.title || `Notes: ${problem.title}`,
            bodyMd: noteBody,
          }),
        });
      }
      return api.fetchWithAuth('/notes', {
        method: 'POST',
        body: JSON.stringify({
          title: `Notes: ${problem.title}`,
          bodyMd: noteBody,
          problemId: problem.id,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['problem', slug] });
    },
  });

  const handleLanguageChange = (newLang: 'cpp' | 'python' | 'java' | 'javascript' | 'c') => {
    setLanguage(newLang);
    setSourceCode(STARTER_TEMPLATES[newLang] || '');
  };

  if (isLoading) {
    return (
      <div className="h-[calc(100vh-8rem)] flex items-center justify-center font-mono text-cyan-400">
        &gt; Loading workspace environment...
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="p-8 text-center font-mono">
        <h2 className="text-xl text-rose-400">Problem Not Found</h2>
        <Link to="/practice" className="text-xs text-cyan-400 hover:underline mt-2 inline-block">
          &larr; Back to Problem List
        </Link>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col gap-3 font-mono">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
        <div className="flex items-center gap-3">
          <Link
            to="/practice"
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-bold text-slate-100 text-sm truncate">{problem.title}</span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
              problem.difficulty === 'EASY'
                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                : problem.difficulty === 'MEDIUM'
                ? 'bg-amber-950/60 text-amber-400 border border-amber-800/40'
                : 'bg-rose-950/60 text-rose-400 border border-rose-800/40'
            }`}
          >
            {problem.difficulty}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as any)}
            className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-400 font-semibold focus:outline-hidden"
          >
            <option value="python">Python 3</option>
            <option value="cpp">C++17</option>
            <option value="java">Java 13</option>
            <option value="javascript">JavaScript (Node)</option>
            <option value="c">C (GCC)</option>
          </select>

          {/* Run Button (Samples only) */}
          <button
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending || submitMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold transition-all disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current text-cyan-400" />
            <span>{runMutation.isPending ? 'Running...' : 'Run Samples'}</span>
          </button>

          {/* Submit Button */}
          <button
            onClick={() => submitMutation.mutate()}
            disabled={runMutation.isPending || submitMutation.isPending}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-500/20 transition-all disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitMutation.isPending ? 'Judging...' : 'Submit'}</span>
          </button>
        </div>
      </div>

      {/* Split View Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* Left Pane: Tabs (Statement / Notes / Submissions) */}
        <div className="lg:col-span-5 flex flex-col rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
          {/* Tabs Bar */}
          <div className="flex items-center border-b border-slate-800 text-xs bg-slate-950/60">
            <button
              onClick={() => setActiveTab('statement')}
              className={`px-4 py-2.5 border-b-2 font-medium transition-colors ${
                activeTab === 'statement'
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Problem Description
            </button>
            <button
              onClick={() => setActiveTab('notes')}
              className={`px-4 py-2.5 border-b-2 font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'notes'
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Personal Notes</span>
            </button>
            <button
              onClick={() => setActiveTab('submissions')}
              className={`px-4 py-2.5 border-b-2 font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'submissions'
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Submissions</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 text-xs font-sans">
            {activeTab === 'statement' && (
              <div className="space-y-4">
                <div className="prose prose-invert prose-slate max-w-none text-xs leading-relaxed">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {problem.statementMd}
                  </ReactMarkdown>
                </div>

                {/* Constraints */}
                {problem.constraintsMd && (
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] space-y-1">
                    <span className="text-slate-400 font-bold uppercase tracking-wider">Constraints:</span>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {problem.constraintsMd}
                    </ReactMarkdown>
                  </div>
                )}

                {/* Sample Test Cases */}
                <div className="space-y-3 pt-2 font-mono">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                    Sample Test Cases:
                  </span>
                  {problem.testCases?.map((tc: any, idx: number) => (
                    <div key={tc.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                      <div className="text-slate-400 font-semibold">Example {idx + 1}:</div>
                      <div>
                        <span className="text-slate-500">Input: </span>
                        <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">{tc.input}</code>
                      </div>
                      <div>
                        <span className="text-slate-500">Expected Output: </span>
                        <code className="text-emerald-400 bg-slate-900 px-1 py-0.5 rounded">{tc.expectedOutput}</code>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-3 h-full flex flex-col font-mono">
                <p className="text-slate-400 text-xs">
                  Attach your personal intuition, edge-case checklist, and time/space complexity notes for this problem.
                </p>
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Write your notes here in Markdown...&#10;- Key pattern: Two-pointer / sliding window&#10;- Time Complexity: O(N)&#10;- Space Complexity: O(1)"
                  className="flex-1 w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-hidden focus:border-cyan-500 resize-none font-mono"
                />
                <button
                  onClick={() => noteMutation.mutate()}
                  disabled={noteMutation.isPending}
                  className="self-end flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold transition-all hover:bg-cyan-400"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{noteMutation.isPending ? 'Saving...' : 'Save Note'}</span>
                </button>
              </div>
            )}

            {activeTab === 'submissions' && (
              <div className="space-y-3 font-mono">
                {isSubmissionsLoading ? (
                  <p className="text-slate-500 text-xs">Loading submissions...</p>
                ) : !submissions || submissions.length === 0 ? (
                  <p className="text-slate-500 text-xs">
                    No submissions yet. Sign in and submit your solution to see history here.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {submissions.map((sub: any) => (
                      <div
                        key={sub.id}
                        className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div className="space-y-0.5">
                          <span
                            className={`font-bold ${
                              sub.status === 'ACCEPTED' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {sub.status}
                          </span>
                          <div className="text-[11px] text-slate-400">
                            {sub.language} • {sub.passedCount}/{sub.totalCount} passed
                            {sub.runtimeMs != null ? ` • ${sub.runtimeMs}ms` : ''}
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {new Date(sub.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Monaco Code Editor + Bottom Console */}
        <div className="lg:col-span-7 flex flex-col rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
          {/* Editor Container */}
          <div className="flex-1 relative min-h-[350px]">
            <Editor
              height="100%"
              theme="vs-dark"
              language={language === 'c' ? 'c' : language === 'cpp' ? 'cpp' : language}
              value={sourceCode}
              onChange={(val) => setSourceCode(val || '')}
              options={{
                fontSize: 13,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 12 },
              }}
            />
          </div>

          {/* Bottom Execution Console */}
          {consoleOpen && (
            <div className="border-t border-slate-800 bg-slate-950 p-4 space-y-3 max-h-56 overflow-y-auto">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-300">Execution Console</span>
                  {runResult && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        runResult.verdict === 'ACCEPTED'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}
                    >
                      {runResult.verdict} ({runResult.passedCount}/{runResult.totalCount})
                    </span>
                  )}
                  {submissionResult && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        submissionResult.status === 'ACCEPTED'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}
                    >
                      VERDICT: {submissionResult.status} ({submissionResult.passedCount}/{submissionResult.totalCount} passed, {submissionResult.runtimeMs}ms)
                    </span>
                  )}
                </div>
              </div>

              {execError && (
                <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs">
                  {execError}
                </div>
              )}

              {/* Test Case Evaluation Tabs */}
              {(runResult?.testCases || submissionResult?.evaluations) && (
                <div className="space-y-2 text-xs">
                  <div className="flex gap-2 border-b border-slate-800 pb-2">
                    {(runResult?.testCases || submissionResult?.evaluations).map((tc: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setActiveTestIndex(idx)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                          activeTestIndex === idx
                            ? 'bg-cyan-500 text-slate-950'
                            : tc.status === 'ACCEPTED'
                            ? 'bg-slate-900 text-emerald-400 border border-slate-800'
                            : 'bg-slate-900 text-rose-400 border border-slate-800'
                        }`}
                      >
                        Case {idx + 1} {tc.status === 'ACCEPTED' ? '✓' : '✗'}
                      </button>
                    ))}
                  </div>

                  {/* Active Case Details */}
                  {(() => {
                    const activeCase = (runResult?.testCases || submissionResult?.evaluations)?.[activeTestIndex];
                    if (!activeCase) return null;
                    return (
                      <div className="space-y-1.5 text-[11px] bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
                        {activeCase.input !== undefined && (
                          <div>
                            <span className="text-slate-500">Input: </span>
                            <span className="text-slate-200">{activeCase.input}</span>
                          </div>
                        )}
                        {activeCase.expectedOutput !== undefined && (
                          <div>
                            <span className="text-slate-500">Expected: </span>
                            <span className="text-emerald-400">{activeCase.expectedOutput}</span>
                          </div>
                        )}
                        {activeCase.stdout !== undefined && (
                          <div>
                            <span className="text-slate-500">Stdout: </span>
                            <span className={activeCase.status === 'ACCEPTED' ? 'text-slate-200' : 'text-rose-400'}>
                              {activeCase.stdout || '(no output)'}
                            </span>
                          </div>
                        )}
                        {activeCase.stderr && (
                          <div className="text-rose-400 p-2 rounded bg-rose-950/40 border border-rose-900/50 mt-1">
                            Error: {activeCase.stderr}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

