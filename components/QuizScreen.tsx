"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import QuestionView, { questionHint } from "./QuestionView";
import { isComplete, isCorrect, isStarted } from "@/lib/quiz";
import { TYPE_LABELS, type Answer, type QuizSession } from "@/lib/types";
import { cn, formatTime } from "@/lib/utils";

interface Props {
  session: QuizSession;
  onChange: (s: QuizSession) => void;
  onSubmit: (finalSession: QuizSession) => void;
  onExit: (s: QuizSession) => void;
}

export default function QuizScreen({ session, onChange, onSubmit, onExit }: Props) {
  const { questions, answers, flags, checked, current, settings } = session;
  const practice = settings.mode === "practice";
  const q = questions[current];
  const answer = answers[current];
  const revealed = practice && checked[current];
  const completeCount = questions.filter((qq, i) => isComplete(qq, answers[i])).length;
  const totalSec = settings.durationMin * 60;

  const [remaining, setRemaining] = useState(() => Math.max(0, (session.endsAt - Date.now()) / 1000));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const submittedRef = useRef(false);
  const enteredAt = useRef(Date.now());
  const sessionRef = useRef(session);
  sessionRef.current = session;

  /** Cộng thời gian đã ở câu hiện tại vào timeSpent. */
  const withTime = useCallback((s: QuizSession): QuizSession => {
    const now = Date.now();
    const delta = Math.max(0, now - enteredAt.current);
    enteredAt.current = now;
    const timeSpent = s.timeSpent.slice();
    timeSpent[s.current] = (timeSpent[s.current] ?? 0) + delta;
    return { ...s, timeSpent };
  }, []);

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit(withTime(sessionRef.current));
  }, [onSubmit, withTime]);

  useEffect(() => {
    const tick = () => {
      const r = Math.max(0, (sessionRef.current.endsAt - Date.now()) / 1000);
      setRemaining(r);
      if (r <= 0) submit();
    };
    tick();
    const t = window.setInterval(tick, 500);
    return () => window.clearInterval(t);
  }, [submit]);

  const go = useCallback(
    (i: number) => {
      const s = sessionRef.current;
      const next = Math.max(0, Math.min(s.questions.length - 1, i));
      setNavOpen(false);
      if (next === s.current) return;
      onChange({ ...withTime(s), current: next });
    },
    [onChange, withTime],
  );

  const setAnswer = useCallback(
    (a: Answer) => {
      const s = sessionRef.current;
      if (s.settings.mode === "practice" && s.checked[s.current]) return;
      const nextAnswers = s.answers.slice();
      nextAnswers[s.current] = a;
      let next: QuizSession = { ...s, answers: nextAnswers };
      // Ôn luyện + một đáp án: chọn là chấm luôn
      if (s.settings.mode === "practice" && s.questions[s.current].type === "single" && typeof a === "number") {
        const c = s.checked.slice();
        c[s.current] = true;
        next = withTime({ ...next, checked: c });
      }
      onChange(next);
    },
    [onChange, withTime],
  );

  const check = useCallback(() => {
    const s = sessionRef.current;
    if (!isComplete(s.questions[s.current], s.answers[s.current])) return;
    const c = s.checked.slice();
    c[s.current] = true;
    onChange(withTime({ ...s, checked: c }));
  }, [onChange, withTime]);

  const toggleFlag = useCallback(() => {
    const s = sessionRef.current;
    const f = s.flags.slice();
    f[s.current] = !f[s.current];
    onChange({ ...s, flags: f });
  }, [onChange]);

  const canCheck = practice && !revealed && q.type !== "single";

  // Phím tắt
  // Ghi nhớ focus hiện tại đến từ chuột hay phím Tab (để Enter chỉ "bấm nút" khi người dùng chủ động Tab tới nút đó).
  const pointerFocusRef = useRef(false);
  useEffect(() => {
    const onPointer = () => {
      pointerFocusRef.current = true;
    };
    const onTab = (e: KeyboardEvent) => {
      if (e.key === "Tab") pointerFocusRef.current = false;
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onTab, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onTab, true);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || exitOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      const s = sessionRef.current;
      const cq = s.questions[s.current];
      if (cq.type === "single" || cq.type === "multi") {
        const letterIdx = "abcdefgh".indexOf(k);
        const numIdx = "12345678".indexOf(k);
        const idx = k.length === 1 ? (letterIdx >= 0 ? letterIdx : numIdx) : -1;
        if (idx >= 0 && idx < cq.options.length) {
          e.preventDefault();
          if (s.settings.mode === "practice" && s.checked[s.current]) return;
          const a = s.answers[s.current];
          if (cq.type === "multi") {
            const sel = Array.isArray(a) ? (a.filter((x) => x !== null) as number[]) : [];
            setAnswer(sel.includes(idx) ? sel.filter((x) => x !== idx) : [...sel, idx].sort((x, y) => x - y));
          } else {
            setAnswer(a === idx && s.settings.mode !== "practice" ? null : idx);
          }
          return;
        }
      }
      if (k === "arrowright") {
        e.preventDefault();
        go(s.current + 1);
      } else if (k === "arrowleft") {
        e.preventDefault();
        go(s.current - 1);
      } else if (k === "f") {
        e.preventDefault();
        toggleFlag();
      } else if (k === "enter") {
        // Nút đang được focus bằng bàn phím (Tab) thì để Enter bấm nút đó; focus do click chuột thì bỏ qua.
        if ((e.target as HTMLElement | null)?.tagName === "BUTTON" && !pointerFocusRef.current) return;
        e.preventDefault();
        if (s.settings.mode === "practice" && !s.checked[s.current] && cq.type !== "single" && isComplete(cq, s.answers[s.current])) check();
        else if (s.current < s.questions.length - 1) go(s.current + 1);
        else setConfirmOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [check, go, setAnswer, toggleFlag, confirmOpen, exitOpen]);

  const timePct = totalSec ? (remaining / totalSec) * 100 : 0;
  const lowTime = remaining <= 60;
  const unanswered = questions.length - completeCount;
  const flaggedCount = flags.filter(Boolean).length;
  const correctSoFar = practice ? questions.filter((qq, i) => checked[i] && isCorrect(qq, answers[i])).length : 0;
  const checkedCount = checked.filter(Boolean).length;

  const navGrid = (
    <div>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
        {questions.map((qq, i) => {
          const a = answers[i];
          const isCur = i === current;
          let state = "bg-white text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600";
          if (practice && checked[i]) {
            state = isCorrect(qq, a) ? "bg-emerald-500 text-white border-emerald-500" : "bg-rose-500 text-white border-rose-500";
          } else if (isComplete(qq, a)) state = "bg-navy-600 text-white border-navy-600";
          else if (isStarted(qq, a)) state = "bg-navy-100 text-navy-800 border-navy-400 border-dashed dark:bg-navy-900/60 dark:text-navy-200";
          return (
            <button
              key={qq.id + i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Câu ${i + 1}${isComplete(qq, a) ? ", đã làm" : ", chưa làm"}${flags[i] ? ", đã gắn cờ" : ""}`}
              aria-current={isCur ? "step" : undefined}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-lg border-2 text-sm font-bold transition hover:scale-105",
                state,
                isCur && "ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900",
              )}
            >
              {i + 1}
              {flags[i] && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] text-amber-950 shadow">⚑</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
        {practice ? (
          <>
            <Legend cls="bg-emerald-500" label="Đúng" />
            <Legend cls="bg-rose-500" label="Sai" />
          </>
        ) : (
          <Legend cls="bg-navy-600" label="Đã làm" />
        )}
        <Legend cls="border-2 border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800" label="Chưa làm" />
        <Legend cls="bg-amber-400" label="Gắn cờ" />
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl animate-fade-in">
      {/* Thanh trạng thái */}
      <div className="card sticky top-[4.5rem] z-20 mb-5 p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <button className="btn-ghost h-11 w-11 shrink-0 !p-0" onClick={() => setExitOpen(true)} aria-label="Thoát">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-sm sm:text-base">
              <span className="truncate font-semibold">
                {settings.name} · <span className="font-normal text-slate-500 dark:text-slate-400">{practice ? "Ôn luyện" : "Thi thử"}</span>
              </span>
              <span className="shrink-0 font-medium text-slate-500 dark:text-slate-400">
                {practice && <span className="hidden sm:inline">{`${correctSoFar}/${checkedCount} đúng · `}</span>}
                {completeCount}/{questions.length} câu
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-valuenow={completeCount} aria-valuemin={0} aria-valuemax={questions.length}>
              <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-300" style={{ width: `${(completeCount / questions.length) * 100}%` }} />
            </div>
          </div>
          <div
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 font-mono text-lg font-bold tabular-nums sm:text-xl",
              lowTime
                ? "animate-pulse bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                : timePct < 25
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                  : "bg-navy-600 text-white",
            )}
            title="Thời gian còn lại"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2M9 2h6" />
            </svg>
            {formatTime(remaining)}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        {/* Câu hỏi */}
        <section className="card p-5 sm:p-8" key={current}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-4 dark:border-slate-700">
            <div className="flex items-baseline gap-3">
              <h2 className="text-xl font-extrabold uppercase tracking-tight sm:text-2xl">
                Câu hỏi: {current + 1}
                <span className="text-slate-400">/{questions.length}</span>
              </h2>
              <span className="rounded-full bg-navy-600/10 px-3 py-1 text-xs font-semibold text-navy-700 dark:bg-navy-400/15 dark:text-navy-200">
                {TYPE_LABELS[q.type]}
              </span>
            </div>
            <button
              type="button"
              onClick={toggleFlag}
              className={cn(
                "btn !px-3 !py-2 text-sm",
                flags[current] ? "bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300" : "btn-secondary !py-1.5",
              )}
              aria-pressed={flags[current]}
            >
              ⚑ {flags[current] ? "Đã gắn cờ" : "Gắn cờ"} <span className="kbd hidden sm:inline-flex">F</span>
            </button>
          </div>

          <h3 className="mt-5 animate-fade-in text-xl font-bold leading-snug sm:text-2xl">{q.question}</h3>
          <p className="mb-5 mt-2 text-sm text-slate-500 dark:text-slate-400">{questionHint(q)}</p>

          <QuestionView q={q} answer={answer} onAnswer={setAnswer} locked={revealed} reveal={revealed} practice={practice} />

          {canCheck && (
            <div className="mt-5 flex justify-end">
              <button className="btn-primary" onClick={check} disabled={!isComplete(q, answer)}>
                Kiểm tra đáp án <span className="kbd border-white/30 bg-white/15 text-white">Enter</span>
              </button>
            </div>
          )}

          {revealed && (
            <div
              className={cn(
                "mt-6 animate-fade-in rounded-xl border-2 p-4 sm:p-5",
                isCorrect(q, answer)
                  ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-500/10"
                  : "border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-500/10",
              )}
            >
              <p className={cn("text-lg font-bold", isCorrect(q, answer) ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300")}>
                {isCorrect(q, answer) ? "🎉 Chính xác!" : "✗ Chưa đúng!"}
              </p>
              {!isCorrect(q, answer) && <CorrectAnswerLine q={q} answer={answer} />}
              {q.explanation && <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">{q.explanation}</p>}
            </div>
          )}

          <div className="mt-7 flex items-center justify-between gap-2 border-t-2 border-slate-100 pt-5 dark:border-slate-800">
            <button className="btn-secondary" onClick={() => go(current - 1)} disabled={current === 0}>
              ← <span className="hidden sm:inline">Câu trước</span>
            </button>
            <button className="btn-secondary lg:hidden" onClick={() => setNavOpen(true)}>
              ☰ Danh sách
            </button>
            {current < questions.length - 1 ? (
              <button className="btn-primary" onClick={() => go(current + 1)}>
                <span className="hidden sm:inline">Câu sau</span> →
              </button>
            ) : (
              <button className="btn-primary" onClick={() => setConfirmOpen(true)}>
                Nộp bài
              </button>
            )}
          </div>
        </section>

        <aside className="hidden lg:block">
          <div className="card sticky top-[12rem] p-5">
            <p className="mb-4 text-lg font-bold">Danh sách câu hỏi</p>
            {navGrid}
            <button className="btn-primary mt-5 w-full" onClick={() => setConfirmOpen(true)}>
              Nộp bài
            </button>
          </div>
        </aside>
      </div>

      <Modal
        open={navOpen}
        title="Danh sách câu hỏi"
        onClose={() => setNavOpen(false)}
        footer={
          <button className="btn-primary w-full" onClick={() => { setNavOpen(false); setConfirmOpen(true); }}>
            Nộp bài
          </button>
        }
      >
        {navGrid}
      </Modal>

      <Modal
        open={confirmOpen}
        title="Nộp bài?"
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirmOpen(false)}>
              Làm tiếp
            </button>
            <button className="btn-primary" onClick={() => { setConfirmOpen(false); submit(); }}>
              Nộp bài
            </button>
          </>
        }
      >
        <p className="text-slate-600 dark:text-slate-300">
          Bạn đã làm <b>{completeCount}</b>/{questions.length} câu. Thời gian còn lại <b>{formatTime(remaining)}</b>.
        </p>
        {unanswered > 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            Còn {unanswered} câu chưa làm xong — các câu này sẽ tính là sai.
          </p>
        )}
        {flaggedCount > 0 && (
          <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300">Có {flaggedCount} câu đang gắn cờ xem lại.</p>
        )}
      </Modal>

      <Modal
        open={exitOpen}
        title="Tạm dừng bài làm?"
        onClose={() => setExitOpen(false)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setExitOpen(false)}>
              Ở lại
            </button>
            <button className="btn-primary" onClick={() => onExit(withTime(sessionRef.current))}>
              Về trang chủ
            </button>
          </>
        }
      >
        <p className="text-slate-600 dark:text-slate-300">
          Bài làm được lưu lại, bạn có thể tiếp tục từ trang chủ. Lưu ý: <b>đồng hồ vẫn tiếp tục chạy</b>.
        </p>
      </Modal>
    </div>
  );
}

/** Dòng "Đáp án đúng: ..." cho câu sai ở chế độ ôn luyện */
export function CorrectAnswerLine({ q, answer }: { q: QuizSession["questions"][number]; answer: Answer }) {
  if (q.type === "single") {
    return (
      <div className="mt-2 space-y-1.5">
        {typeof answer === "number" && (
          <p className="text-slate-600 dark:text-slate-300">
            Bạn chọn: <b>{String.fromCharCode(65 + answer)}.</b> <span className="line-through decoration-rose-400">{q.options[answer]}</span>
          </p>
        )}
        <p className="rounded-lg border-2 border-emerald-300 bg-white px-3 py-2 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">
          ✓ Đáp án đúng: <b>{String.fromCharCode(65 + q.answer)}. {q.options[q.answer]}</b>
        </p>
      </div>
    );
  }
  if (q.type === "multi") {
    return (
      <div className="mt-2 rounded-lg border-2 border-emerald-300 bg-white px-3 py-2 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">
        ✓ Đáp án đúng:
        <ul className="mt-1 list-none space-y-0.5 font-semibold">
          {q.answers.map((i) => (
            <li key={i}>
              {String.fromCharCode(65 + i)}. {q.options[i]}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (q.type === "match") {
    return (
      <div className="mt-2 rounded-lg border-2 border-emerald-300 bg-white px-3 py-2 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">
        ✓ Cách ghép đúng:
        <ul className="mt-1 space-y-0.5">
          {q.pairs.map((p, i) => (
            <li key={i}>
              <b>{p.left}</b> → {p.right}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="mt-2 rounded-lg border-2 border-emerald-300 bg-white px-3 py-2 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">
      ✓ Cách xếp đúng:
      <ul className="mt-1 space-y-0.5">
        {q.groups.map((g, i) => (
          <li key={i}>
            <b>{g.name}:</b> {g.items.join("; ")}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={cn("h-3.5 w-3.5 rounded", cls)} />
      {label}
    </span>
  );
}
