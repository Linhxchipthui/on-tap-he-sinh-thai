"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import { LETTERS, type QuizSession } from "@/lib/types";
import { cn, formatTime } from "@/lib/utils";

interface Props {
  session: QuizSession;
  onChange: (s: QuizSession) => void;
  onSubmit: () => void;
  onExit: () => void;
}

export default function QuizScreen({ session, onChange, onSubmit, onExit }: Props) {
  const { questions, answers, flags, current, settings } = session;
  const practice = settings.mode === "practice";
  const q = questions[current];
  const selected = answers[current];
  const revealed = practice && selected !== null;
  const answeredCount = answers.filter((a) => a !== null).length;
  const totalSec = settings.durationMin * 60;

  const [remaining, setRemaining] = useState(() => Math.max(0, (session.endsAt - Date.now()) / 1000));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const submittedRef = useRef(false);

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit();
  }, [onSubmit]);

  // Đồng hồ đếm ngược — tính theo thời điểm kết thúc nên không lệch khi tab bị ẩn
  useEffect(() => {
    const tick = () => {
      const r = Math.max(0, (session.endsAt - Date.now()) / 1000);
      setRemaining(r);
      if (r <= 0) submit();
    };
    tick();
    const t = window.setInterval(tick, 500);
    return () => window.clearInterval(t);
  }, [session.endsAt, submit]);

  const go = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(questions.length - 1, i));
      if (next !== current) onChange({ ...session, current: next });
      setNavOpen(false);
    },
    [current, questions.length, onChange, session],
  );

  const choose = useCallback(
    (opt: number) => {
      if (practice && answers[current] !== null) return; // ôn luyện: khóa sau khi chọn
      const nextAnswers = answers.slice();
      nextAnswers[current] = answers[current] === opt && !practice ? null : opt;
      onChange({ ...session, answers: nextAnswers });
    },
    [answers, current, onChange, practice, session],
  );

  const toggleFlag = useCallback(() => {
    const f = flags.slice();
    f[current] = !f[current];
    onChange({ ...session, flags: f });
  }, [flags, current, onChange, session]);

  // Phím tắt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || exitOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      const letterIdx = ["a", "b", "c", "d"].indexOf(k);
      const numIdx = ["1", "2", "3", "4"].indexOf(k);
      if (letterIdx >= 0 || numIdx >= 0) {
        e.preventDefault();
        choose(letterIdx >= 0 ? letterIdx : numIdx);
      } else if (k === "arrowright" || k === "n") {
        e.preventDefault();
        go(current + 1);
      } else if (k === "arrowleft" || k === "p") {
        e.preventDefault();
        go(current - 1);
      } else if (k === "f") {
        e.preventDefault();
        toggleFlag();
      } else if (k === "enter") {
        if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return;
        e.preventDefault();
        if (current < questions.length - 1) go(current + 1);
        else setConfirmOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, go, toggleFlag, current, questions.length, confirmOpen, exitOpen]);

  const timePct = totalSec ? (remaining / totalSec) * 100 : 0;
  const lowTime = remaining <= 60;
  const progressPct = (answeredCount / questions.length) * 100;
  const unanswered = questions.length - answeredCount;
  const flaggedCount = flags.filter(Boolean).length;

  const navGrid = (
    <div>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
        {questions.map((qq, i) => {
          const a = answers[i];
          const isCur = i === current;
          let state = "bg-white text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
          if (a !== null) {
            if (practice)
              state =
                a === qq.answer
                  ? "bg-emerald-500 text-white border-emerald-500"
                  : "bg-rose-500 text-white border-rose-500";
            else state = "bg-sky-600 text-white border-sky-600";
          }
          return (
            <button
              key={qq.id + i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Câu ${i + 1}${a !== null ? ", đã làm" : ", chưa làm"}${flags[i] ? ", đã gắn cờ" : ""}`}
              aria-current={isCur ? "step" : undefined}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-lg border text-sm font-semibold transition hover:scale-105",
                state,
                isCur && "ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900",
              )}
            >
              {i + 1}
              {flags[i] && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] text-amber-950 shadow">
                  ⚑
                </span>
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
          <Legend cls="bg-sky-600" label="Đã làm" />
        )}
        <Legend cls="border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800" label="Chưa làm" />
        <Legend cls="bg-amber-400" label="Gắn cờ" />
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl animate-fade-in">
      {/* Thanh trên: thời gian + tiến độ */}
      <div className="card sticky top-[4.25rem] z-20 mb-4 p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <button className="btn-ghost h-10 w-10 shrink-0 !p-0" onClick={() => setExitOpen(true)} aria-label="Thoát">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-sm">
              <span className="truncate font-medium">
                {settings.name} · <span className="text-slate-500 dark:text-slate-400">{practice ? "Ôn luyện" : "Thi thử"}</span>
              </span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">
                {answeredCount}/{questions.length} câu
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-valuenow={answeredCount} aria-valuemin={0} aria-valuemax={questions.length}>
              <div className="h-full rounded-full bg-emerald-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
          <div
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 font-mono text-base font-bold tabular-nums sm:text-lg",
              lowTime
                ? "animate-pulse bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                : timePct < 25
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
            )}
            aria-live="off"
            title="Thời gian còn lại"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2M9 2h6" />
            </svg>
            {formatTime(remaining)}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Câu hỏi */}
        <section className="card p-5 sm:p-7" key={current}>
          <div className="flex items-start justify-between gap-3">
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              Câu {current + 1}/{questions.length}
            </span>
            <button
              type="button"
              onClick={toggleFlag}
              className={cn(
                "btn !px-3 !py-1.5 text-xs",
                flags[current]
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
                  : "btn-secondary",
              )}
              aria-pressed={flags[current]}
            >
              ⚑ {flags[current] ? "Đã gắn cờ" : "Gắn cờ xem lại"} <span className="kbd hidden sm:inline-flex">F</span>
            </button>
          </div>

          <h2 className="mt-4 animate-fade-in text-lg font-semibold leading-relaxed sm:text-xl">{q.question}</h2>

          <div className="mt-5 space-y-3">
            {q.options.map((opt, i) => {
              const isSel = selected === i;
              const isAns = q.answer === i;
              let cls =
                "border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-slate-700 dark:hover:border-emerald-600 dark:hover:bg-emerald-500/5";
              let badge = "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
              if (revealed) {
                if (isAns) {
                  cls = "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10";
                  badge = "bg-emerald-500 text-white";
                } else if (isSel) {
                  cls = "border-rose-500 bg-rose-50 dark:bg-rose-500/10";
                  badge = "bg-rose-500 text-white";
                } else cls = "border-slate-200 opacity-60 dark:border-slate-700";
              } else if (isSel) {
                cls = "border-sky-500 bg-sky-50 dark:bg-sky-500/10";
                badge = "bg-sky-600 text-white";
              }
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(i)}
                  disabled={revealed}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition disabled:cursor-default sm:p-4",
                    cls,
                  )}
                >
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold", badge)}>
                    {LETTERS[i]}
                  </span>
                  <span className="pt-1 leading-relaxed">{opt}</span>
                  {revealed && isAns && <span className="ml-auto pt-1 text-emerald-600 dark:text-emerald-400">✓</span>}
                  {revealed && isSel && !isAns && <span className="ml-auto pt-1 text-rose-600 dark:text-rose-400">✗</span>}
                </button>
              );
            })}
          </div>

          {revealed && (
            <div
              className={cn(
                "mt-5 animate-fade-in rounded-xl border p-4",
                selected === q.answer
                  ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-500/10"
                  : "border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-500/10",
              )}
            >
              <p className={cn("font-semibold", selected === q.answer ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300")}>
                {selected === q.answer ? "🎉 Chính xác!" : "✗ Chưa đúng!"}
              </p>
              {selected !== q.answer && selected !== null && (
                <div className="mt-2 space-y-1.5 text-sm">
                  <p className="text-slate-600 dark:text-slate-300">
                    Bạn chọn: <b>{LETTERS[selected]}.</b> <span className="line-through decoration-rose-400">{q.options[selected]}</span>
                  </p>
                  <p className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">
                    ✓ Đáp án đúng: <b>{LETTERS[q.answer]}. {q.options[q.answer]}</b>
                  </p>
                </div>
              )}
              {q.explanation && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">{q.explanation}</p>}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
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

        {/* Bảng điều hướng (desktop) */}
        <aside className="hidden lg:block">
          <div className="card sticky top-[11rem] p-5">
            <p className="mb-4 font-semibold">Danh sách câu hỏi</p>
            {navGrid}
            <button className="btn-primary mt-5 w-full" onClick={() => setConfirmOpen(true)}>
              Nộp bài
            </button>
          </div>
        </aside>
      </div>

      {/* Bảng điều hướng (mobile) */}
      <Modal open={navOpen} title="Danh sách câu hỏi" onClose={() => setNavOpen(false)}
        footer={<button className="btn-primary w-full" onClick={() => { setNavOpen(false); setConfirmOpen(true); }}>Nộp bài</button>}>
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
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Bạn đã làm <b>{answeredCount}</b>/{questions.length} câu. Thời gian còn lại <b>{formatTime(remaining)}</b>.
        </p>
        {unanswered > 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            Còn {unanswered} câu chưa làm — các câu này sẽ tính là sai.
          </p>
        )}
        {flaggedCount > 0 && (
          <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Có {flaggedCount} câu đang gắn cờ xem lại.
          </p>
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
            <button className="btn-primary" onClick={onExit}>
              Về trang chủ
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Bài làm được lưu lại, bạn có thể tiếp tục từ trang chủ. Lưu ý: <b>đồng hồ vẫn tiếp tục chạy</b>.
        </p>
      </Modal>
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
