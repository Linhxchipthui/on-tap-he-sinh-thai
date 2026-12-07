"use client";

import { useState } from "react";
import { LETTERS, type Answer, type AttemptGroup, type AttemptMatch, type AttemptMulti, type AttemptQuestion, type AttemptSingle } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props<Q extends AttemptQuestion = AttemptQuestion> {
  q: Q;
  answer: Answer;
  onAnswer: (a: Answer) => void;
  /** Không cho thay đổi nữa (đã kiểm tra / xem lại). */
  locked: boolean;
  /** Hiện đúng/sai. */
  reveal: boolean;
  /** Ôn luyện: chọn 1 đáp án là chốt luôn, không bỏ chọn. */
  practice?: boolean;
}

const arr = (a: Answer): (number | null)[] => (Array.isArray(a) ? a : []);

export default function QuestionView(p: Props) {
  switch (p.q.type) {
    case "single":
    case "multi":
      return <ChoiceView {...(p as Props<AttemptSingle | AttemptMulti>)} />;
    case "match":
      return <MatchView {...(p as Props<AttemptMatch>)} />;
    case "group":
      return <GroupView {...(p as Props<AttemptGroup>)} />;
  }
}

/** Gợi ý thao tác dưới tiêu đề câu hỏi */
export function questionHint(q: AttemptQuestion) {
  switch (q.type) {
    case "single":
      return "Chọn 1 đáp án đúng";
    case "multi":
      return `Chọn ${q.answers.length} đáp án đúng`;
    case "match":
      return "Chọn một thẻ bên dưới rồi bấm vào ô trống để ghép (hoặc kéo thả)";
    case "group":
      return "Chọn một thẻ bên dưới rồi bấm vào cột phù hợp (hoặc kéo thả)";
  }
}

/* ------------------------- Một / nhiều đáp án ------------------------- */

function ChoiceView({ q, answer, onAnswer, locked, reveal, practice }: Props<AttemptSingle | AttemptMulti>) {
  const multi = q.type === "multi";
  const selected: number[] = multi ? (arr(answer).filter((x) => x !== null) as number[]) : typeof answer === "number" ? [answer] : [];
  const correct = q.type === "multi" ? q.answers : [q.answer];

  const click = (i: number) => {
    if (locked) return;
    if (multi) {
      const next = selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i].sort((a, b) => a - b);
      onAnswer(next);
    } else {
      onAnswer(answer === i && !practice ? null : i);
    }
  };

  return (
    <div>
      {multi && !reveal && (
        <p className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400">
          Đã chọn {selected.length}/{correct.length}
        </p>
      )}
      <div className={cn("grid gap-3", q.options.length > 2 && "md:grid-cols-2")}>
        {q.options.map((opt, i) => {
          const isSel = selected.includes(i);
          const isAns = correct.includes(i);
          let cls = "border-slate-200 bg-slate-50 hover:border-navy-400 hover:bg-white dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-navy-400";
          let badge = "bg-white text-navy-800 ring-1 ring-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-600";
          let mark: React.ReactNode = null;
          if (reveal) {
            if (isAns && isSel) {
              cls = "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15";
              badge = "bg-emerald-500 text-white";
              mark = <span className="text-emerald-600 dark:text-emerald-400">✓</span>;
            } else if (isAns) {
              cls = "border-emerald-500 border-dashed bg-emerald-50/60 dark:bg-emerald-500/10";
              badge = "bg-emerald-500 text-white";
              mark = <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Đáp án đúng</span>;
            } else if (isSel) {
              cls = "border-rose-500 bg-rose-50 dark:bg-rose-500/15";
              badge = "bg-rose-500 text-white";
              mark = <span className="text-rose-600 dark:text-rose-400">✗</span>;
            } else cls = "border-slate-200 bg-slate-50 opacity-55 dark:border-slate-700 dark:bg-slate-800/40";
          } else if (isSel) {
            cls = "border-navy-600 bg-navy-600/5 ring-2 ring-navy-600/20 dark:border-navy-400 dark:bg-navy-400/10";
            badge = "bg-navy-600 text-white";
          }
          return (
            <button
              key={i}
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={isSel}
              onClick={() => click(i)}
              disabled={locked}
              className={cn("flex w-full items-center gap-3 rounded-xl border-2 p-4 text-left transition disabled:cursor-default", cls)}
            >
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center text-base font-bold", multi ? "rounded-md" : "rounded-full", badge)}>
                {multi && isSel && !reveal ? "✓" : LETTERS[i]}
              </span>
              <span className="flex-1 text-[1.02rem] leading-relaxed">{opt}</span>
              {mark && <span className="shrink-0">{mark}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------ Ghép cặp ------------------------------ */

function MatchView({ q, answer, onAnswer, locked, reveal }: Props<AttemptMatch>) {
  const placed = q.pairs.map((_, i) => arr(answer)[i] ?? null);
  const [chip, setChip] = useState<number | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const pool = q.rights.map((_, ri) => ri).filter((ri) => !placed.includes(ri));

  const place = (s: number, ri: number) => {
    const next = placed.map((x) => (x === ri ? null : x));
    next[s] = ri;
    onAnswer(next);
    setChip(null);
    setSlot(null);
  };
  const clear = (s: number) => {
    const next = placed.slice();
    next[s] = null;
    onAnswer(next);
  };
  const clickSlot = (s: number) => {
    if (locked) return;
    if (chip !== null) return place(s, chip);
    if (placed[s] !== null) return clear(s);
    setSlot(slot === s ? null : s);
  };
  const clickChip = (ri: number) => {
    if (locked) return;
    if (slot !== null) return place(slot, ri);
    setChip(chip === ri ? null : ri);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        {q.pairs.map((pair, i) => {
          const ri = placed[i];
          const ok = ri !== null && q.rights[ri] === pair.right;
          return (
            <div key={i} className="grid items-stretch gap-2 sm:grid-cols-[2rem_1fr_1fr] sm:gap-3">
              <span className="hidden items-center justify-center text-lg font-bold text-slate-500 sm:flex">{i + 1}</span>
              <div className="tag-red flex items-center justify-center">
                <span className="mr-2 font-bold sm:hidden">{i + 1}.</span>
                {pair.left}
              </div>
              <button
                type="button"
                disabled={locked}
                onClick={() => clickSlot(i)}
                onDragOver={(e) => {
                  if (locked) return;
                  e.preventDefault();
                  setOver(i);
                }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const v = Number(e.dataTransfer.getData("text/plain"));
                  if (!Number.isNaN(v)) place(i, v);
                }}
                className={cn(
                  "slot flex min-h-[3.25rem] flex-col items-center justify-center px-3 py-2 text-center disabled:cursor-default",
                  (slot === i || over === i) && "border-navy-500 bg-navy-500/10",
                  chip !== null && ri === null && "border-navy-400",
                  ri !== null && !reveal && "border-solid border-navy-600 bg-navy-600/5 dark:border-navy-400",
                  reveal && (ok ? "border-solid border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15" : "border-solid border-rose-500 bg-rose-50 dark:bg-rose-500/15"),
                )}
                aria-label={`Ô ghép cho ${pair.left}`}
              >
                {ri !== null ? (
                  <span
                    draggable={!locked}
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", String(ri))}
                    className="font-medium"
                  >
                    {reveal && (ok ? "✓ " : "✗ ")}
                    {q.rights[ri]}
                  </span>
                ) : (
                  <span className="text-sm text-slate-400">{reveal ? "Chưa ghép" : slot === i ? "Chọn thẻ bên dưới…" : "Thả vào đây"}</span>
                )}
                {reveal && !ok && <span className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">Đúng: {pair.right}</span>}
              </button>
            </div>
          );
        })}
      </div>

      {!locked && (
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Các thẻ ({pool.length})
          </p>
          {pool.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Đã ghép hết. Bấm vào ô đã ghép để gỡ ra.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {pool.map((ri) => (
                <button
                  key={ri}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(ri))}
                  onClick={() => clickChip(ri)}
                  className={cn("chip cursor-grab active:cursor-grabbing", chip === ri && "animate-pop border-navy-600 bg-white ring-2 ring-navy-600/30")}
                >
                  {q.rights[ri]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Phân nhóm ------------------------------ */

function GroupView({ q, answer, onAnswer, locked, reveal }: Props<AttemptGroup>) {
  const placed = q.pool.map((_, i) => arr(answer)[i] ?? null);
  const [chip, setChip] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const pool = q.pool.map((_, i) => i).filter((i) => placed[i] === null);

  const assign = (item: number, g: number | null) => {
    const next = placed.slice();
    next[item] = g;
    onAnswer(next);
    setChip(null);
  };

  const cols = q.groups.length === 2 ? "md:grid-cols-2" : q.groups.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-4";

  return (
    <div className="space-y-5">
      <div className={cn("grid gap-4", cols)}>
        {q.groups.map((g, gi) => {
          const items = placed.map((x, i) => (x === gi ? i : -1)).filter((i) => i >= 0);
          const empty = Math.max(0, g.items.length - items.length);
          const missing = reveal ? q.pool.map((it, i) => ({ it, i })).filter(({ it, i }) => it.group === gi && placed[i] !== gi) : [];
          return (
            <div
              key={gi}
              onClick={() => !locked && chip !== null && assign(chip, gi)}
              onDragOver={(e) => {
                if (locked) return;
                e.preventDefault();
                setOver(gi);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const v = Number(e.dataTransfer.getData("text/plain"));
                if (!Number.isNaN(v)) assign(v, gi);
              }}
              className={cn(
                "flex flex-col overflow-hidden rounded-xl border-2 border-slate-200 bg-white transition dark:border-slate-700 dark:bg-slate-900",
                !locked && chip !== null && "cursor-pointer border-navy-400 hover:bg-navy-500/5",
                over === gi && "border-navy-500 bg-navy-500/10",
              )}
            >
              <div className="tag-red rounded-none">{g.name}</div>
              <div className="flex flex-1 flex-col gap-2 p-3">
                {items.map((i) => {
                  const ok = q.pool[i].group === gi;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={locked}
                      draggable={!locked}
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (chip !== null) assign(chip, gi);
                        else assign(i, null);
                      }}
                      title={locked ? undefined : "Bấm để gỡ ra"}
                      className={cn(
                        "chip disabled:cursor-default",
                        !reveal && "border-navy-600/40 bg-navy-600/5",
                        reveal && (ok ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15" : "border-rose-500 bg-rose-50 dark:bg-rose-500/15"),
                      )}
                    >
                      {reveal && (ok ? "✓ " : "✗ ")}
                      {q.pool[i].text}
                      {reveal && !ok && (
                        <span className="mt-1 block text-xs font-semibold text-emerald-700 dark:text-emerald-400">Thuộc: {q.groups[q.pool[i].group].name}</span>
                      )}
                    </button>
                  );
                })}
                {!reveal &&
                  Array.from({ length: empty }).map((_, k) => (
                    <div key={`e${k}`} className="slot flex min-h-[3rem] items-center justify-center text-sm text-slate-400">
                      {chip !== null ? "Bấm để thả vào" : ""}
                    </div>
                  ))}
                {reveal &&
                  missing.map(({ it, i }) => (
                    <div key={`m${i}`} className="rounded-xl border-2 border-dashed border-emerald-500 px-3 py-2 text-center text-sm text-emerald-800 dark:text-emerald-300">
                      Thiếu: {it.text}
                    </div>
                  ))}
              </div>
            </div>
          );
        })}
      </div>

      {!locked && (
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Các thẻ cần xếp ({pool.length})
          </p>
          {pool.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Đã xếp hết. Bấm vào thẻ trong cột để gỡ ra.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {pool.map((i) => (
                <button
                  key={i}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
                  onClick={() => setChip(chip === i ? null : i)}
                  className={cn("chip cursor-grab active:cursor-grabbing", chip === i && "animate-pop border-navy-600 bg-white ring-2 ring-navy-600/30")}
                >
                  {q.pool[i].text}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
