"use client";

import { useMemo, useState } from "react";
import QuestionView from "./QuestionView";
import { partialScore, scoreSession } from "@/lib/quiz";
import { TYPE_LABELS, type QuizSession, type ResultMark } from "@/lib/types";
import { cn, formatDuration, formatTime } from "@/lib/utils";

type Filter = "all" | "wrong" | "correct" | "flagged";

interface Props {
  session: QuizSession;
  onRetry: () => void;
  onRetryWrong: () => void;
  onHome: () => void;
  onLeaderboard: () => void;
}

export default function ResultScreen({ session, onRetry, onRetryWrong, onHome, onLeaderboard }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const s = useMemo(() => scoreSession(session), [session]);
  const usedMs = Math.min((session.finishedAt ?? Date.now()) - session.startedAt, session.settings.durationMin * 60_000);
  const answeredTime = session.timeSpent.reduce((a, b) => a + b, 0);
  const avgMs = s.total ? answeredTime / s.total : 0;

  const items = session.questions
    .map((q, i) => ({ q, i, a: session.answers[i], flag: session.flags[i], mark: s.marks[i], ms: session.timeSpent[i] ?? 0 }))
    .filter(({ mark, flag }) => {
      if (filter === "correct") return mark === "c";
      if (filter === "wrong") return mark !== "c";
      if (filter === "flagged") return flag;
      return true;
    });

  const verdict =
    s.percent >= 90 ? "Xuất sắc! 🌟" : s.percent >= 75 ? "Rất tốt! 👏" : s.percent >= 50 ? "Khá ổn, cố gắng thêm nhé! 💪" : "Cần ôn tập thêm 📚";
  const ringColor = s.percent >= 75 ? "#10b981" : s.percent >= 50 ? "#f59e0b" : "#c8102e";
  const flaggedCount = session.flags.filter(Boolean).length;
  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: s.total },
    { id: "wrong", label: "Câu sai", count: s.wrong + s.blank },
    { id: "correct", label: "Câu đúng", count: s.correct },
    ...(flaggedCount ? [{ id: "flagged" as const, label: "Gắn cờ", count: flaggedCount }] : []),
  ];
  const slowest = Math.max(1, ...session.timeSpent);

  return (
    <div className="mx-auto w-full max-w-5xl animate-fade-in space-y-6">
      {/* Tổng quan */}
      <section className="card overflow-hidden">
        <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
          <div
            className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
            style={{ background: `conic-gradient(${ringColor} ${s.percent * 3.6}deg, rgb(148 163 184 / 0.22) 0deg)` }}
          >
            <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
              <span className="text-4xl font-extrabold">{s.score10.toFixed(1)}</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">/ 10 điểm</span>
            </div>
          </div>
          <div className="w-full flex-1 text-center sm:text-left">
            <p className="text-slate-500 dark:text-slate-400">
              {session.settings.name} · {session.settings.mode === "exam" ? "Thi thử tính giờ" : "Ôn luyện"}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold">{verdict}</h1>
            <p className="mt-1 text-lg text-slate-600 dark:text-slate-300">
              Trả lời đúng <b>{s.correct}</b>/{s.total} câu ({s.percent}%)
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <Stat label="Đúng" value={s.correct} cls="text-emerald-600 dark:text-emerald-400" />
              <Stat label="Sai" value={s.wrong} cls="text-brand-600 dark:text-brand-400" />
              <Stat label="Bỏ trống" value={s.blank} cls="text-slate-600 dark:text-slate-300" />
              <Stat label="Thời gian" value={formatTime(usedMs / 1000)} cls="text-navy-600 dark:text-navy-400" />
              <Stat label="TB mỗi câu" value={`${(avgMs / 1000).toFixed(1)}s`} cls="text-navy-600 dark:text-navy-400" />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t-2 border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:flex-wrap sm:justify-end dark:border-slate-800 dark:bg-slate-900/60">
          <button className="btn-secondary" onClick={onHome}>
            Về trang chủ
          </button>
          <button className="btn-secondary" onClick={onLeaderboard}>
            🏆 Bảng xếp hạng
          </button>
          {s.wrong + s.blank > 0 && (
            <button className="btn-secondary" onClick={onRetryWrong}>
              Ôn lại {s.wrong + s.blank} câu sai
            </button>
          )}
          <button className="btn-primary" onClick={onRetry}>
            ↻ Làm lại (xáo trộn mới)
          </button>
        </div>
      </section>

      {/* Bảng điểm chi tiết */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-xl font-bold">Bảng điểm chi tiết</h2>
          <div className="flex flex-wrap gap-1.5">
            {s.marks.map((m, i) => (
              <a key={i} href={`#cau-${i + 1}`} title={`Câu ${i + 1}`}>
                <Dot mark={m} />
              </a>
            ))}
          </div>
        </div>
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full text-left text-sm sm:text-base">
            <thead className="sticky top-0 bg-white text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Câu</th>
                <th className="px-2 py-3">Nội dung</th>
                <th className="hidden px-2 py-3 md:table-cell">Loại</th>
                <th className="px-2 py-3 text-center">Kết quả</th>
                <th className="px-5 py-3 text-right">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {session.questions.map((q, i) => {
                const ms = session.timeSpent[i] ?? 0;
                const ps = partialScore(q, session.answers[i]);
                return (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-5 py-2.5 font-bold">
                      <a href={`#cau-${i + 1}`} className="hover:text-brand-600">
                        {i + 1}
                      </a>
                    </td>
                    <td className="max-w-[16rem] truncate px-2 py-2.5 sm:max-w-md">{q.question}</td>
                    <td className="hidden px-2 py-2.5 text-slate-500 md:table-cell">{TYPE_LABELS[q.type]}</td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <Dot mark={s.marks[i]} />
                        {ps && s.marks[i] !== "b" && (
                          <span className="text-xs text-slate-500">
                            {ps.ok}/{ps.total}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-2.5 text-right tabular-nums">
                      <div className="flex items-center justify-end gap-2">
                        <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-slate-800">
                          <span className="block h-full rounded-full bg-navy-500" style={{ width: `${(ms / slowest) * 100}%` }} />
                        </span>
                        {(ms / 1000).toFixed(1)}s
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Xem lại */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-white">Xem lại bài làm</h2>
          <div className="flex flex-wrap gap-1 rounded-xl bg-white/10 p-1 ring-1 ring-white/20" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold transition",
                  filter === t.id ? "bg-white text-navy-900 shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white",
                )}
              >
                {t.label} <span className="ml-0.5 text-xs opacity-70">({t.count})</span>
              </button>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="card p-8 text-center text-slate-500 dark:text-slate-400">Không có câu nào trong mục này.</div>
        ) : (
          <ul className="space-y-4">
            {items.map(({ q, i, a, flag, mark, ms }) => (
              <li
                key={q.id + i}
                id={`cau-${i + 1}`}
                className={cn("card scroll-mt-24 border-l-[6px] p-5 sm:p-6", mark === "c" ? "border-l-emerald-500" : mark === "b" ? "border-l-slate-400" : "border-l-brand-600")}
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-base font-extrabold uppercase">Câu {i + 1}</span>
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-xs font-bold",
                      mark === "c"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : mark === "b"
                          ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          : "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
                    )}
                  >
                    {mark === "c" ? "Đúng" : mark === "b" ? "Chưa trả lời" : "Sai"}
                  </span>
                  <span className="rounded-md bg-navy-600/10 px-2 py-0.5 text-xs font-semibold text-navy-700 dark:text-navy-200">{TYPE_LABELS[q.type]}</span>
                  <span className="text-xs text-slate-500">⏱ {formatDuration(ms)}</span>
                  {flag && <span className="text-xs text-amber-600 dark:text-amber-400">⚑ Gắn cờ</span>}
                </div>
                <p className="mb-4 mt-2 text-lg font-semibold leading-relaxed">{q.question}</p>
                <QuestionView q={q} answer={a} onAnswer={() => undefined} locked reveal />
                {q.explanation && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-4 leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                    <span className="font-semibold">💡 Giải thích: </span>
                    <span className="whitespace-pre-line">{q.explanation}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function Dot({ mark, size = "md" }: { mark: ResultMark; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full",
        size === "sm" ? "h-3 w-3" : "h-4 w-4",
        mark === "c" ? "bg-emerald-500" : mark === "w" ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-600",
      )}
      aria-label={mark === "c" ? "Đúng" : mark === "w" ? "Sai" : "Bỏ trống"}
    />
  );
}

function Stat({ label, value, cls }: { label: string; value: string | number; cls: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-center dark:bg-slate-800/60">
      <p className={cn("text-2xl font-extrabold tabular-nums", cls)}>{value}</p>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
