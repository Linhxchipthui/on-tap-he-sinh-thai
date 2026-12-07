"use client";

import { useState } from "react";
import { DEFAULT_DURATION_MIN, DEFAULT_TOPIC } from "@/lib/questions";
import type { HistoryEntry, QuizMode, QuizSession, QuizSettings } from "@/lib/types";
import { cn, formatTime } from "@/lib/utils";

interface Props {
  questionCount: number;
  initialName: string;
  resumable: QuizSession | null;
  history: HistoryEntry[];
  onStart: (s: QuizSettings) => void;
  onResume: () => void;
  onDiscardResume: () => void;
  onManage: () => void;
  onClearHistory: () => void;
}

const MODES: { id: QuizMode; title: string; desc: string; icon: string }[] = [
  {
    id: "practice",
    title: "Ôn luyện có giải thích ngay",
    desc: "Chọn đáp án là biết đúng/sai kèm lời giải thích. Phù hợp để học.",
    icon: "📖",
  },
  {
    id: "exam",
    title: "Thi thử tính giờ",
    desc: "Làm như thi thật, được đổi đáp án, chỉ xem kết quả sau khi nộp bài.",
    icon: "⏱️",
  },
];

export default function StartScreen(p: Props) {
  const [name, setName] = useState(p.initialName);
  const [mode, setMode] = useState<QuizMode>("practice");
  const [duration, setDuration] = useState(DEFAULT_DURATION_MIN);
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleO, setShuffleO] = useState(true);
  const [touched, setTouched] = useState(false);

  const nameError = touched && !name.trim() ? "Vui lòng nhập tên của bạn." : "";
  const canStart = p.questionCount > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!name.trim() || !canStart) return;
    p.onStart({
      name: name.trim(),
      mode,
      durationMin: Math.min(180, Math.max(1, Math.round(duration) || DEFAULT_DURATION_MIN)),
      shuffleQuestions: shuffleQ,
      shuffleOptions: shuffleO,
    });
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl animate-fade-in gap-6 lg:grid-cols-[1fr_340px]">
      <section className="card overflow-hidden">
        <div className="relative bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-600 px-6 py-8 text-white sm:px-8">
          <div className="pointer-events-none absolute -right-8 -top-8 text-[140px] leading-none opacity-15 select-none">🌿</div>
          <p className="text-sm font-medium uppercase tracking-wider text-emerald-100">Đề ôn tập trắc nghiệm</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{DEFAULT_TOPIC}</h1>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-white/15 px-3 py-1">{p.questionCount} câu hỏi</span>
            <span className="rounded-full bg-white/15 px-3 py-1">4 đáp án A, B, C, D</span>
            <span className="rounded-full bg-white/15 px-3 py-1">{duration} phút</span>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-6 p-6 sm:p-8">
          <div>
            <label htmlFor="name" className="label">
              Họ và tên người làm bài
            </label>
            <input
              id="name"
              className={cn("input", nameError && "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30")}
              placeholder="Ví dụ: Nguyễn Văn A"
              value={name}
              maxLength={60}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
            />
            {nameError && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{nameError}</p>}
          </div>

          <fieldset>
            <legend className="label">Chế độ làm bài</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {MODES.map((m) => (
                <label
                  key={m.id}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl border-2 p-4 transition",
                    mode === m.id
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600",
                  )}
                >
                  <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
                  <span className="text-2xl" aria-hidden>
                    {m.icon}
                  </span>
                  <span>
                    <span className="block font-semibold">{m.title}</span>
                    <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">{m.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-[160px_1fr] sm:items-end">
            <div>
              <label htmlFor="duration" className="label">
                Thời gian (phút)
              </label>
              <input
                id="duration"
                type="number"
                min={1}
                max={180}
                className="input"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pb-2.5 text-sm">
              <Toggle checked={shuffleQ} onChange={setShuffleQ} label="Xáo trộn câu hỏi" />
              <Toggle checked={shuffleO} onChange={setShuffleO} label="Xáo trộn đáp án" />
            </div>
          </div>

          {!canStart && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              Bộ câu hỏi đang trống. Hãy vào “Quản lý câu hỏi” để thêm hoặc khôi phục bộ mẫu.
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" className="btn-primary flex-1 py-3 text-base" disabled={!canStart}>
              Bắt đầu làm bài
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </button>
            <button type="button" className="btn-secondary py-3" onClick={p.onManage}>
              ⚙️ Quản lý câu hỏi
            </button>
          </div>
        </form>
      </section>

      <aside className="space-y-6">
        {p.resumable && (
          <div className="card border-emerald-300 p-5 dark:border-emerald-700">
            <p className="font-semibold">Bạn có bài làm dở</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {p.resumable.settings.name} · {p.resumable.answers.filter((a) => a !== null).length}/{p.resumable.questions.length} câu ·{" "}
              {p.resumable.settings.mode === "exam" ? "Thi thử" : "Ôn luyện"}
            </p>
            <div className="mt-4 flex gap-2">
              <button className="btn-primary flex-1" onClick={p.onResume}>
                Tiếp tục
              </button>
              <button className="btn-secondary" onClick={p.onDiscardResume}>
                Bỏ
              </button>
            </div>
          </div>
        )}

        <div className="card p-5">
          <p className="font-semibold">Phím tắt khi làm bài</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-2">
              <span className="kbd">A</span>
              <span className="kbd">B</span>
              <span className="kbd">C</span>
              <span className="kbd">D</span> hoặc <span className="kbd">1</span>–<span className="kbd">4</span> chọn đáp án
            </li>
            <li className="flex items-center gap-2">
              <span className="kbd">←</span>
              <span className="kbd">→</span> câu trước / câu sau
            </li>
            <li className="flex items-center gap-2">
              <span className="kbd">F</span> gắn cờ xem lại
            </li>
            <li className="flex items-center gap-2">
              <span className="kbd">Enter</span> sang câu tiếp theo
            </li>
          </ul>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="font-semibold">Lịch sử gần đây</p>
            {p.history.length > 0 && (
              <button className="text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400" onClick={p.onClearHistory}>
                Xóa
              </button>
            )}
          </div>
          {p.history.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Chưa có lượt làm bài nào.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {p.history.map((h) => {
                const pct = h.total ? Math.round((h.correct / h.total) * 100) : 0;
                return (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{h.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {h.mode === "exam" ? "Thi thử" : "Ôn luyện"} · {formatTime(h.durationSec)} ·{" "}
                        {new Date(h.at).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-lg px-2 py-1 text-xs font-semibold",
                        pct >= 80
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : pct >= 50
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
                      )}
                    >
                      {h.correct}/{h.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 select-none"
    >
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
      <span>{label}</span>
    </button>
  );
}
