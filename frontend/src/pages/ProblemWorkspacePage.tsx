import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useThemeStore } from '../store/themeStore';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Play,
  Send,
  FileText,
  History,
  BookOpen,
  ArrowLeft,
  Save,
  ChevronDown,
  ChevronUp,
  Terminal,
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
  const { isDark } = useThemeStore();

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

  const { data: submissions, isLoading: isSubmissionsLoading } = useQuery({
    queryKey: ['problem-submissions', problem?.id],
    queryFn: () => api.fetchWithAuth<any[]>(`/problems/${problem.id}/submissions`),
    enabled: !!problem?.id && activeTab === 'submissions',
  });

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
      setActiveTestIndex(0);
      setConsoleOpen(true);
    },
    onError: (err: any) => {
      setRunResult(null);
      setSubmissionResult(null);
      setExecError(err.message || 'Failed to execute code');
      setConsoleOpen(true);
    },
  });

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
      setActiveTestIndex(0);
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
      <div className="h-[calc(100vh-5rem)] flex items-center justify-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        Loading workspace...
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="p-12 text-center space-y-3">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--hard)' }}>Problem not found</h2>
        <Link to="/practice" className="text-sm hover:underline" style={{ color: 'var(--accent-blue)' }}>
          ← Back to Problemset
        </Link>
      </div>
    );
  }

  const cases = runResult?.testCases || submissionResult?.evaluations;
  const activeCase = cases?.[activeTestIndex];

  return (
    <div className="h-[calc(100vh-4.9rem)] flex flex-col gap-2">
      {/* Compact LeetCode Workspace Action Bar */}
      <div className="np-surface rounded-md px-3 py-1.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/practice"
            className="flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium hover:bg-[var(--bg-elevated)] shrink-0"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Problems</span>
          </Link>
          <span className="w-px h-4" style={{ backgroundColor: 'var(--border-main)' }} />
          <h1 className="text-sm font-semibold truncate">{problem.title}</h1>
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
              problem.difficulty === 'EASY'
                ? 'badge-easy'
                : problem.difficulty === 'MEDIUM'
                ? 'badge-medium'
                : 'badge-hard'
            }`}
          >
            {problem.difficulty === 'EASY' ? 'Easy' : problem.difficulty === 'MEDIUM' ? 'Medium' : 'Hard'}
          </span>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as any)}
            className="px-2.5 py-1 rounded np-input text-xs font-medium"
          >
            <option value="python">Python 3</option>
            <option value="cpp">C++17</option>
            <option value="java">Java 13</option>
            <option value="javascript">JavaScript</option>
            <option value="c">C (GCC)</option>
          </select>

          <button
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending || submitMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1 rounded np-btn-secondary text-xs disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runMutation.isPending ? 'Running...' : 'Run'}</span>
          </button>

          <button
            onClick={() => submitMutation.mutate()}
            disabled={runMutation.isPending || submitMutation.isPending}
            className="flex items-center gap-1.5 px-3.5 py-1 rounded np-btn-primary text-xs disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitMutation.isPending ? 'Judging...' : 'Submit'}</span>
          </button>
        </div>
      </div>

      {/* Split Pane Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-2 min-h-0">
        {/* Left Pane: Description / Notes / Submissions */}
        <div className="lg:col-span-5 np-surface rounded-md flex flex-col min-h-0 overflow-hidden">
          <div
            className="flex items-center border-b px-1 shrink-0 text-xs"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-main)',
            }}
          >
            {[
              { key: 'statement', label: 'Description', icon: BookOpen },
              { key: 'notes', label: 'Notes', icon: FileText },
              { key: 'submissions', label: 'Submissions', icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className="relative flex items-center gap-1.5 px-3 py-2.5 font-medium transition-colors"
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

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {activeTab === 'statement' && (
              <>
                <div className="np-markdown np-markdown-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {problem.statementMd}
                  </ReactMarkdown>
                </div>

                {/* Sample Examples */}
                {problem.testCases?.length > 0 && (
                  <div className="space-y-3 pt-2">
                    {problem.testCases.map((tc: any, idx: number) => (
                      <div key={tc.id} className="space-y-1.5">
                        <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          Example {idx + 1}:
                        </div>
                        <div
                          className="rounded-md border-l-2 pl-3 py-2 pr-3 space-y-1 font-mono text-xs"
                          style={{
                            backgroundColor: 'var(--bg-code)',
                            borderColor: 'var(--border-strong)',
                          }}
                        >
                          <div>
                            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>Input: </span>
                            <span>{tc.input}</span>
                          </div>
                          <div>
                            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>Output: </span>
                            <span style={{ color: 'var(--easy)' }}>{tc.expectedOutput}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {problem.constraintsMd && (
                  <div className="space-y-1.5 pt-2">
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Constraints:
                    </div>
                    <div
                      className="rounded-md p-3 border np-markdown np-markdown-sm"
                      style={{
                        backgroundColor: 'var(--bg-code)',
                        borderColor: 'var(--border-main)',
                      }}
                    >
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {problem.constraintsMd}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'notes' && (
              <div className="h-full flex flex-col gap-3">
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Keep track of your approach, edge cases, and complexity analysis in Markdown.
                </p>
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Approach:&#10;- Key observation...&#10;- Time Complexity: O(n)&#10;- Space Complexity: O(1)"
                  className="flex-1 min-h-[260px] w-full p-3 rounded-md np-input text-xs font-mono resize-none leading-relaxed"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px]" style={{ color: 'var(--easy)' }}>
                    {noteMutation.isSuccess ? 'Saved' : ''}
                  </span>
                  <button
                    onClick={() => noteMutation.mutate()}
                    disabled={noteMutation.isPending}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md np-btn-primary text-xs disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{noteMutation.isPending ? 'Saving...' : 'Save Note'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'submissions' && (
              <div className="space-y-2">
                {isSubmissionsLoading ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading submissions...</p>
                ) : !submissions || submissions.length === 0 ? (
                  <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                    No submissions yet. Submit your solution to see history here.
                  </p>
                ) : (
                  submissions.map((sub: any) => (
                    <div
                      key={sub.id}
                      className="p-3 rounded-md border flex items-center justify-between gap-2 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-code)',
                        borderColor: 'var(--border-main)',
                      }}
                    >
                      <div className="space-y-0.5">
                        <div
                          className="font-semibold"
                          style={{ color: sub.status === 'ACCEPTED' ? 'var(--easy)' : 'var(--hard)' }}
                        >
                          {sub.status.replace(/_/g, ' ')}
                        </div>
                        <div className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {sub.language} · {sub.passedCount}/{sub.totalCount} passed
                          {sub.runtimeMs != null ? ` · ${sub.runtimeMs}ms` : ''}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {new Date(sub.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Code Editor + Console */}
        <div className="lg:col-span-7 flex flex-col gap-2 min-h-0">
          {/* Monaco Editor Card */}
          <div className="flex-1 np-surface rounded-md overflow-hidden flex flex-col min-h-[280px]">
            <div
              className="px-3 py-1.5 border-b flex items-center justify-between text-xs shrink-0"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-main)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="font-semibold">Code</span>
              <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {language.toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-h-0">
              <Editor
                height="100%"
                theme={isDark ? 'vs-dark' : 'light'}
                language={language === 'c' ? 'c' : language === 'cpp' ? 'cpp' : language}
                value={sourceCode}
                onChange={(val) => setSourceCode(val || '')}
                options={{
                  fontSize: 13.5,
                  fontFamily: "'JetBrains Mono', monospace",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 12 },
                }}
              />
            </div>
          </div>

          {/* Collapsible Test Result Console */}
          <div className="np-surface rounded-md overflow-hidden shrink-0">
            <button
              onClick={() => setConsoleOpen((prev) => !prev)}
              className="w-full px-3.5 py-2 flex items-center justify-between text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderBottom: consoleOpen ? '1px solid var(--border-main)' : 'none',
              }}
            >
              <div className="flex items-center gap-2 font-semibold">
                <Terminal className="w-3.5 h-3.5" style={{ color: 'var(--brand-text)' }} />
                <span>Test Result</span>
                {runResult && (
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      runResult.verdict === 'ACCEPTED' ? 'badge-easy' : 'badge-hard'
                    }`}
                  >
                    {runResult.verdict} · {runResult.passedCount}/{runResult.totalCount}
                  </span>
                )}
                {submissionResult && (
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      submissionResult.status === 'ACCEPTED' ? 'badge-easy' : 'badge-hard'
                    }`}
                  >
                    {submissionResult.status} · {submissionResult.passedCount}/{submissionResult.totalCount} ({submissionResult.runtimeMs}ms)
                  </span>
                )}
              </div>
              {consoleOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>

            {consoleOpen && (
              <div className="p-3.5 max-h-48 overflow-y-auto space-y-3 text-xs">
                {!execError && !cases && (
                  <p style={{ color: 'var(--text-muted)' }}>
                    Run your code against sample tests or submit to evaluate all test cases.
                  </p>
                )}

                {execError && (
                  <div
                    className="p-3 rounded-md border"
                    style={{
                      backgroundColor: 'var(--hard-soft)',
                      borderColor: 'var(--hard)',
                      color: 'var(--hard)',
                    }}
                  >
                    {execError}
                  </div>
                )}

                {cases && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {cases.map((tc: any, idx: number) => {
                        const passed = tc.status === 'ACCEPTED';
                        const active = activeTestIndex === idx;
                        return (
                          <button
                            key={idx}
                            onClick={() => setActiveTestIndex(idx)}
                            className="px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 border"
                            style={{
                              backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                              borderColor: active ? 'var(--border-strong)' : 'var(--border-main)',
                              color: passed ? 'var(--easy)' : 'var(--hard)',
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: passed ? 'var(--easy)' : 'var(--hard)' }}
                            />
                            Case {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    {activeCase && (
                      <div className="space-y-2 font-mono text-xs">
                        {activeCase.input !== undefined && (
                          <div className="p-2.5 rounded" style={{ backgroundColor: 'var(--bg-code)' }}>
                            <div className="text-[10px] uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>Input</div>
                            <div>{activeCase.input}</div>
                          </div>
                        )}
                        {activeCase.expectedOutput !== undefined && (
                          <div className="p-2.5 rounded" style={{ backgroundColor: 'var(--bg-code)' }}>
                            <div className="text-[10px] uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>Expected</div>
                            <div style={{ color: 'var(--easy)' }}>{activeCase.expectedOutput}</div>
                          </div>
                        )}
                        {activeCase.stdout !== undefined && (
                          <div className="p-2.5 rounded" style={{ backgroundColor: 'var(--bg-code)' }}>
                            <div className="text-[10px] uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>Output</div>
                            <div style={{ color: activeCase.status === 'ACCEPTED' ? 'var(--text-primary)' : 'var(--hard)' }}>
                              {activeCase.stdout || '(empty)'}
                            </div>
                          </div>
                        )}
                        {activeCase.stderr && (
                          <div
                            className="p-2.5 rounded border whitespace-pre-wrap"
                            style={{
                              backgroundColor: 'var(--hard-soft)',
                              borderColor: 'var(--hard)',
                              color: 'var(--hard)',
                            }}
                          >
                            {activeCase.stderr}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
