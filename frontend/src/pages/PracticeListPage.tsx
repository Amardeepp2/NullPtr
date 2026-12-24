import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import {
  Code2,
  Search,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  ArrowRight,
  Filter,
} from "lucide-react";

export const PracticeListPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<string>("");
  const [status, setStatus] = useState<string>("ALL");

  const { data, isLoading } = useQuery({
    queryKey: ["problems", page, search, difficulty, status],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        status,
      });
      if (search) params.set("search", search);
      if (difficulty) params.set("difficulty", difficulty);

      return api.fetchWithAuth<any>(`/problems?${params.toString()}`);
    },
  });

  const problems = data?.items || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-6">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-mono text-slate-100 flex items-center gap-2">
            <Code2 className="w-6 h-6 text-cyan-400" />
            <span>DSA Problem Repository</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-1">
            Practice curated DSA problems across arrays, dynamic programming, and trees.
          </p>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center gap-3 font-mono text-xs">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search problems by title or topic..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-hidden focus:border-cyan-500"
          />
        </div>

        {/* Difficulty Filter */}
        <select
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs focus:outline-hidden focus:border-cyan-500"
        >
          <option value="">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>

        {/* Status Filter */}
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs focus:outline-hidden focus:border-cyan-500"
        >
          <option value="ALL">All Status</option>
          <option value="SOLVED">Solved</option>
          <option value="ATTEMPTED">Attempted</option>
          <option value="UNATTEMPTED">Unattempted</option>
        </select>
      </div>

      {/* Problems List Table */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden font-mono">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3.5 px-4 w-12 text-center">Status</th>
              <th className="py-3.5 px-4">Problem Title</th>
              <th className="py-3.5 px-4">Topics</th>
              <th className="py-3.5 px-4 w-28">Difficulty</th>
              <th className="py-3.5 px-4 w-28 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={5} className="py-4 px-4 bg-slate-900/40" />
                </tr>
              ))
            ) : problems.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-500">
                  No problems found matching your filters.
                </td>
              </tr>
            ) : (
              problems.map((problem: any) => (
                <tr
                  key={problem.id}
                  className="hover:bg-slate-800/30 transition-colors group"
                >
                  <td className="py-3.5 px-4 text-center">
                    {problem.userStatus === "SOLVED" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                    ) : problem.userStatus === "ATTEMPTED" ? (
                      <Clock className="w-4 h-4 text-amber-400 mx-auto" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-600 mx-auto" />
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <Link
                      to={`/practice/${problem.slug}`}
                      className="font-medium text-slate-100 group-hover:text-cyan-400 transition-colors"
                    >
                      {problem.title}
                    </Link>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <div className="flex flex-wrap gap-1">
                      {problem.topics?.map((t: any) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded bg-slate-800/80 text-[10px] text-slate-300"
                        >
                          {t.title}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        problem.difficulty === "EASY"
                          ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/40"
                          : problem.difficulty === "MEDIUM"
                            ? "bg-amber-950/60 text-amber-400 border border-amber-800/40"
                            : "bg-rose-950/60 text-rose-400 border border-rose-800/40"
                      }`}
                    >
                      {problem.difficulty}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/practice/${problem.slug}`}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 transition-all font-semibold text-[11px]"
                    >
                      <span>Solve</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-800 text-xs">
            <span className="text-slate-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
