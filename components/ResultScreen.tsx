"use client";

import { useMemo, useState } from "react";
import { LETTERS, type QuizSession } from "@/lib/types";
import { cn, formatTime, scoreSession } from "@/lib/utils";

type Filter = "all" | "wrong" | "correct" | "flagged";

interface Props {
  session: QuizSession;
  onRetry: () => void;
  onRetryWrong: () => void;
  onHome: () => void;
}

export default function ResultScreen({ session, onRetry, onRetryWrong, onHome }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const s = useMemo(() => scoreSession(session), [session]);
  const usedSec = Math.round(((session.finishedAt ?? Date.now()) - session.startedAt) / 1000);
  const usedCapped = Math.min(usedSec, session.settings.durationMin * 60);

  const items = session.questions
    .map((q, i) => ({ q, i, a: session.answers[i], flag: session.flags[i] }))
    .filter(({ q, a, flag }) => {
      if (filter === "correct") return a === q.answer;
      if (filter === "wrong") return a !== q.answer;
      if (filter === "flagged") return flag;
      return true;
    });

  const verdict =
    s.percent >= 90 ? "Xuất sắc! 🌟" : s.percent >= 75 ? "Rất tốt! 👏" : s.percent >= 50 ? "Khá ổn, cố gắng thêm nhé! 💪" : "Cần ôn tập thêm 📚";

  const ringColor = s.percent >= 75 ? "#10b981" : s.percent >= 50 ? "#f59e0b" : "#f43f5e";
  const flaggedCount = session.flags.filter(Boolean).length;
  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: s.total },
    { id: "wrong", label: "Câu sai", count: s.wrong + s.blank },
    { id: "correct", label: "Câu đúng", count: s.correct },
    ...(flaggedCount ? [{ id: "flagged" as const, label: "Gắn cờ", count: flaggedCount }] : []),
  ];

  return (
    <div className="mx-auto w-full max-w-4xl animate-fade-in space-y-6">
      <section className="card overflow-hidden">
        <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
          <div
            className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
            style={{ background: `conic-gradient(${ringColor} ${s.percent * 3.6}deg, rgb(148 163 184 / 0.2) 0deg)` }}
          >
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
              <span className="text-3xl font-bold">{s.score10.toFixed(1)}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">/ 10 điểm</span>
            </div>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {session.settings.name} · {session.settings.mode === "exam" ? "Thi thử tính giờ" : "Ôn luyện"}
            </p>
            <h1 className="mt-1 text-2xl font-bold">{verdict}</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              Bạn trả lời đúng <b>{s.correct}</b>/{s.total} câu ({s.percent}%).
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Đúng" value={s.correct} cls="text-emerald-600 dark:text-emerald-400" />
              <Stat label="Sai" value={s.wrong} cls="text-rose-600 dark:text-rose-400" />
              <Stat label="Bỏ trống" value={s.blank} cls="text-slate-600 dark:text-slate-300" />
              <Stat label="Thời gian" value={formatTime(usedCapped)} cls="text-sky-600 dark:text-sky-400" />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 p-4 sm:flex-row sm:justify-end dark:border-slate-800 dark:bg-slate-900/60">
          <button className="btn-secondary" onClick={onHome}>
            Về trang chủ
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

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Xem lại bài làm</h2>
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  filter === t.id
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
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
            {items.map(({ q, i, a, flag }) => {
              const ok = a === q.answer;
              return (
                <li key={q.id + i} className={cn("card border-l-4 p-5", ok ? "border-l-emerald-500" : a === null ? "border-l-slate-400" : "border-l-rose-500")}>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">Câu {i + 1}</span>
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 text-xs font-semibold",
                        ok
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : a === null
                            ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
                      )}
                    >
                      {ok ? "Đúng" : a === null ? "Chưa trả lời" : "Sai"}
                    </span>
                    {flag && <span className="text-xs text-amber-600 dark:text-amber-400">⚑ Gắn cờ</span>}
                  </div>
                  <p className="mt-2 font-medium leading-relaxed">{q.question}</p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oi) => {
                      const isAns = oi === q.answer;
                      const isSel = oi === a;
                      return (
                        <li
                          key={oi}
                          className={cn(
                            "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
                            isAns
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200"
                              : isSel
                                ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-500/10 dark:text-rose-200"
                                : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400",
                          )}
                        >
                          <b>{LETTERS[oi]}.</b>
                          <span className="flex-1">{opt}</span>
                          {isAns && <span aria-label="Đáp án đúng">✓</span>}
                          {isSel && !isAns && <span aria-label="Bạn chọn">✗</span>}
                        </li>
                      );
                    })}
                  </ul>
                  {q.explanation && (
                    <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                      <span className="font-semibold">💡 Giải thích: </span>
                      <span className="whitespace-pre-line">{q.explanation}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, cls }: { label: string; value: string | number; cls: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2 text-center dark:bg-slate-800/60">
      <p className={cn("text-xl font-bold tabular-nums", cls)}>{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
