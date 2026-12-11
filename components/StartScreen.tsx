"use client";

import { useMemo, useState } from "react";
import { DEFAULT_DURATION_MIN, DEFAULT_QUESTION_COUNT, DEFAULT_TOPIC } from "@/lib/questions";
import { countByTopic, filterByTopics } from "@/lib/topics";
import { TOPIC_LABELS, TOPICS, TYPE_LABELS, type Topic, type HistoryEntry, type Question, type QuestionType, type QuizMode, type QuizSession, type QuizSettings } from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";

interface Props {
  questions: Question[];
  initialName: string;
  resumable: QuizSession | null;
  history: HistoryEntry[];
  onStart: (s: QuizSettings) => void;
  onResume: () => void;
  onDiscardResume: () => void;
  onManage: () => void;
  onLeaderboard: () => void;
}

const MODES: { id: QuizMode; title: string; desc: string; icon: string }[] = [
  { id: "practice", title: "Ôn luyện có giải thích ngay", desc: "Trả lời xong là biết đúng/sai, kèm đáp án đúng và giải thích.", icon: "📖" },
  { id: "exam", title: "Thi thử tính giờ", desc: "Làm như thi thật, được sửa đáp án, xem kết quả sau khi nộp bài.", icon: "⏱️" },
];

export default function StartScreen(p: Props) {
  const [name, setName] = useState(p.initialName);
  const [mode, setMode] = useState<QuizMode>("practice");
  const [duration, setDuration] = useState(DEFAULT_DURATION_MIN);
  const [count, setCount] = useState(DEFAULT_QUESTION_COUNT);
  const [topics, setTopics] = useState<Topic[]>([]);
  const topicCounts = useMemo(() => countByTopic(p.questions), [p.questions]);
  const toggleTopic = (t: Topic) => setTopics((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : TOPICS.filter((x) => x === t || cur.includes(x))));
  const pickRandomTopic = () => {
    const pool = (["TCB", "OM", "MAG"] as Topic[]).filter((t) => topicCounts[t] > 0);
    if (pool.length) setTopics([pool[Math.floor(Math.random() * pool.length)]]);
  };
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleO, setShuffleO] = useState(true);
  const [touched, setTouched] = useState(false);

  const counts = useMemo(() => {
    const c: Record<QuestionType, number> = { single: 0, multi: 0, match: 0, group: 0 };
    p.questions.forEach((q) => c[q.type]++);
    return c;
  }, [p.questions]);

  const nameError = touched && !name.trim() ? "Vui lòng nhập tên của bạn." : "";
  const canStart = p.questions.length > 0;
  const total = useMemo(() => filterByTopics(p.questions, topics).length, [p.questions, topics]);
  const topicSummary = topics.length ? topics.map((t) => t).join(" + ") : "Tất cả chủ đề";
  const perRound = Math.min(total, Math.max(1, Math.round(count) || DEFAULT_QUESTION_COUNT));
  const best = useMemo(() => {
    const sorted = p.history
      .slice()
      .sort((a, b) => b.correct / Math.max(1, b.total) - a.correct / Math.max(1, a.total) || a.durationMs - b.durationMs);
    return sorted.slice(0, 5);
  }, [p.history]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!name.trim() || !canStart) return;
    p.onStart({
      name: name.trim(),
      mode,
      durationMin: Math.min(300, Math.max(1, Math.round(duration) || DEFAULT_DURATION_MIN)),
      questionCount: perRound,
      topics: topics.length ? topics : undefined,
      shuffleQuestions: shuffleQ,
      shuffleOptions: shuffleO,
    });
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl animate-fade-in gap-6 lg:grid-cols-[1fr_360px]">
      <section className="card overflow-hidden">
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-6 py-8 text-white sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-6 -top-10 select-none text-[160px] leading-none opacity-15">🌿</div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-white/80">Đề ôn tập trắc nghiệm</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{DEFAULT_TOPIC}</h1>
          <div className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
            <span className="rounded-full bg-white px-3 py-1.5 text-brand-700">Ngân hàng {total} câu</span>
            {(Object.keys(counts) as QuestionType[])
              .filter((t) => counts[t] > 0)
              .map((t) => (
                <span key={t} className="rounded-full bg-white/15 px-3 py-1.5 ring-1 ring-white/30">
                  {TYPE_LABELS[t]}: {counts[t]}
                </span>
              ))}
            <span className="rounded-full bg-white/15 px-3 py-1.5 ring-1 ring-white/30">📝 {perRound} câu/lượt · ⏱ {duration} phút</span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 ring-1 ring-white/30">🏷 {topicSummary}</span>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-7 p-6 sm:p-10">
          <div>
            <label htmlFor="name" className="label">
              Họ và tên người làm bài
            </label>
            <input
              id="name"
              className={cn("input text-lg", nameError && "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30")}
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
                      ? "border-brand-600 bg-brand-50 ring-2 ring-brand-600/15 dark:bg-brand-500/10"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600",
                  )}
                >
                  <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
                  <span className="text-3xl" aria-hidden>
                    {m.icon}
                  </span>
                  <span>
                    <span className="block text-base font-bold">{m.title}</span>
                    <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">{m.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="label">Chủ đề câu hỏi</legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTopics([])}
                className={cn("topic-chip", topics.length === 0 ? "topic-chip-on" : "topic-chip-off")}
              >
                🎲 Ngẫu nhiên tất cả <span className="opacity-70">({p.questions.length})</span>
              </button>
              {TOPICS.filter((t) => topicCounts[t] > 0).map((t) => (
                <button key={t} type="button" aria-pressed={topics.includes(t)} onClick={() => toggleTopic(t)} className={cn("topic-chip", topics.includes(t) ? "topic-chip-on" : "topic-chip-off")}>
                  {t !== "HST" && <b>{t}</b>} {TOPIC_LABELS[t]} <span className="opacity-70">({topicCounts[t]})</span>
                </button>
              ))}
              <button type="button" onClick={pickRandomTopic} className="topic-chip border-dashed border-slate-300 text-slate-600 hover:border-brand-400 hover:text-brand-700 dark:border-slate-600 dark:text-slate-300">
                🎯 Bốc thăm 1 công ty
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Chọn một hoặc nhiều công ty (TCB, OM, MAG), hoặc để “Ngẫu nhiên tất cả” để trộn câu hỏi mọi chủ đề. Câu hỏi được bốc ngẫu nhiên trong phạm vi đã chọn ({total} câu).
            </p>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-[170px_170px_1fr] sm:items-end">
            <div>
              <label htmlFor="count" className="label">
                Số câu mỗi lượt
              </label>
              <input id="count" type="number" min={1} max={total || 1} className="input" value={count} onChange={(e) => setCount(Number(e.target.value))} />
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold">
                {[20, 30, 50].filter((n) => n < total).map((n) => (
                  <button key={n} type="button" onClick={() => setCount(n)} className={cn("rounded-md px-2 py-1", perRound === n ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300")}>
                    {n}
                  </button>
                ))}
                <button type="button" onClick={() => setCount(total)} className={cn("rounded-md px-2 py-1", perRound === total ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300")}>
                  Tất cả
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="duration" className="label">
                Thời gian (phút)
              </label>
              <input id="duration" type="number" min={1} max={300} className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 pb-3">
              <Toggle checked={shuffleQ} onChange={setShuffleQ} label="Xáo trộn câu hỏi" />
              <Toggle checked={shuffleO} onChange={setShuffleO} label="Xáo trộn đáp án" />
            </div>
          </div>

          {!canStart && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              Bộ câu hỏi đang trống. Hãy vào “Quản lý câu hỏi” để thêm hoặc khôi phục bộ mẫu.
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" className="btn-primary flex-1 py-4 text-lg" disabled={!canStart}>
              Bắt đầu làm bài
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </button>
            <button type="button" className="btn-secondary py-4" onClick={p.onManage}>
              ⚙️ Quản lý câu hỏi
            </button>
          </div>
        </form>
      </section>

      <aside className="space-y-6">
        {p.resumable && (
          <div className="card border-2 border-brand-300 p-5 dark:border-brand-700">
            <p className="text-lg font-bold">Bạn có bài làm dở</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {p.resumable.settings.name} · {p.resumable.questions.length} câu · {p.resumable.settings.mode === "exam" ? "Thi thử" : "Ôn luyện"}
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
          <div className="flex items-center justify-between">
            <p className="text-lg font-bold">🏆 Top điểm cao</p>
            <button className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400" onClick={p.onLeaderboard}>
              Xem bảng xếp hạng →
            </button>
          </div>
          {best.length === 0 ? (
            <p className="mt-2 text-slate-500 dark:text-slate-400">Chưa có lượt làm bài nào.</p>
          ) : (
            <ol className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {best.map((h, i) => (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-6 text-center text-lg">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{h.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {h.mode === "exam" ? "Thi thử" : "Ôn luyện"} · {formatDuration(h.durationMs)}
                    </p>
                  </div>
                  <span className="rounded-lg bg-emerald-100 px-2 py-1 text-sm font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {h.correct}/{h.total}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="card p-5">
          <p className="text-lg font-bold">Các dạng câu hỏi</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li>
              <b>Một đáp án:</b> phím <span className="kbd">A</span>–<span className="kbd">D</span> hoặc <span className="kbd">1</span>–<span className="kbd">4</span>
            </li>
            <li>
              <b>Nhiều đáp án:</b> bấm để chọn/bỏ chọn từng đáp án
            </li>
            <li>
              <b>Ghép cặp / Phân nhóm:</b> chọn thẻ rồi bấm vào ô (hoặc kéo thả)
            </li>
            <li className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="kbd">←</span>
              <span className="kbd">→</span> chuyển câu · <span className="kbd">F</span> gắn cờ · <span className="kbd">Enter</span> kiểm tra / câu sau
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex select-none items-center gap-2.5 font-medium">
      <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700")}>
        <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
      <span>{label}</span>
    </button>
  );
}
