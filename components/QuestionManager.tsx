"use client";

import { useMemo, useState } from "react";
import Modal from "./Modal";
import { JSON_TEMPLATE, TEXT_TEMPLATE, exportQuestions, parseJsonQuestions, parseTextQuestions, type ImportResult } from "@/lib/importers";
import { SAMPLE_QUESTIONS } from "@/lib/questions";
import { normalizeQuestion } from "@/lib/quiz";
import { countByTopic, topicsOf } from "@/lib/topics";
import { LETTERS, MAX_OPTIONS, MIN_OPTIONS, TOPIC_LABELS, TOPICS, TYPE_LABELS, type MatchPair, type Question, type QuestionType, type Topic } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  questions: Question[];
  onChange: (qs: Question[]) => void;
  onBack: () => void;
}

interface Draft {
  id: string | null;
  type: QuestionType;
  question: string;
  explanation: string;
  options: string[];
  correct: number[];
  pairs: MatchPair[];
  groups: { name: string; itemsText: string }[];
  /** Chủ đề gán thủ công; rỗng = tự nhận diện. */
  topics: Topic[];
}

const emptyDraft = (type: QuestionType = "single"): Draft => ({
  id: null,
  type,
  question: "",
  explanation: "",
  options: ["", "", "", ""],
  correct: [0],
  pairs: [
    { left: "", right: "" },
    { left: "", right: "" },
    { left: "", right: "" },
  ],
  groups: [
    { name: "", itemsText: "" },
    { name: "", itemsText: "" },
  ],
  topics: [],
});

function toDraft(q: Question): Draft {
  const d = emptyDraft(q.type);
  d.id = q.id;
  d.question = q.question;
  d.explanation = q.explanation;
  d.topics = q.topics ? [...q.topics] : [];
  if (q.type === "single") {
    d.options = [...q.options];
    d.correct = [q.answer];
  } else if (q.type === "multi") {
    d.options = [...q.options];
    d.correct = [...q.answers];
  } else if (q.type === "match") d.pairs = q.pairs.map((p) => ({ ...p }));
  else d.groups = q.groups.map((g) => ({ name: g.name, itemsText: g.items.join("\n") }));
  return d;
}

function fromDraft(d: Draft) {
  const base = { id: d.id ?? undefined, type: d.type, question: d.question, explanation: d.explanation, topics: d.topics };
  if (d.type === "single") return normalizeQuestion({ ...base, options: d.options, answer: d.correct[0] });
  if (d.type === "multi") return normalizeQuestion({ ...base, options: d.options, answers: d.correct });
  if (d.type === "match") return normalizeQuestion({ ...base, pairs: d.pairs });
  return normalizeQuestion({
    ...base,
    groups: d.groups.map((g) => ({ name: g.name, items: g.itemsText.split("\n").map((x) => x.trim()).filter(Boolean) })),
  });
}

type Confirm = { title: string; message: string; action: () => void; danger?: boolean } | null;

export default function QuestionManager({ questions, onChange, onBack }: Props) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<QuestionType | "all">("all");
  const [topicFilter, setTopicFilter] = useState<Topic | "all">("all");
  const topicCounts = useMemo(() => countByTopic(questions), [questions]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [toast, setToast] = useState("");

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2500);
  };

  const counts = useMemo(() => {
    const c: Record<QuestionType, number> = { single: 0, multi: 0, match: 0, group: 0 };
    questions.forEach((q) => c[q.type]++);
    return c;
  }, [questions]);

  const filtered = useMemo(() => {
    const t = search.trim().toLowerCase();
    return questions
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => typeFilter === "all" || q.type === typeFilter)
      .filter(({ q }) => topicFilter === "all" || topicsOf(q).includes(topicFilter))
      .filter(({ q }) => !t || JSON.stringify(q).toLowerCase().includes(t));
  }, [questions, search, typeFilter, topicFilter]);

  const saveDraft = () => {
    if (!draft) return;
    if (draft.type === "single" && draft.correct.length !== 1) return setDraftError("Chọn đúng 1 đáp án đúng.");
    const res = fromDraft(draft);
    if ("error" in res) return setDraftError(`Chưa hợp lệ: ${res.error}.`);
    const q = res.q;
    if (draft.id) onChange(questions.map((x) => (x.id === draft.id ? q : x)));
    else onChange([...questions, q]);
    flash(draft.id ? "Đã cập nhật câu hỏi." : "Đã thêm câu hỏi mới.");
    setDraft(null);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(exportQuestions(questions), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bo-cau-hoi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-5xl animate-fade-in">
      <div className="mb-5 flex flex-wrap items-center gap-3 text-white">
        <button className="btn-on-blue h-11 w-11 !p-0" onClick={onBack} aria-label="Quay lại">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold sm:text-3xl">Quản lý bộ câu hỏi</h1>
          <p className="text-white/75">{questions.length} câu · lưu tự động trên trình duyệt này</p>
        </div>
      </div>

      <div className="card mb-4 space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input className="input sm:max-w-xs" placeholder="🔍 Tìm câu hỏi..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="flex flex-1 flex-wrap gap-2 sm:justify-end">
            <button className="btn-primary" onClick={() => { setDraftError(""); setDraft(emptyDraft(typeFilter === "all" ? "single" : typeFilter)); }}>
              + Thêm câu hỏi
            </button>
            <button className="btn-secondary" onClick={() => setImportOpen(true)}>
              ⇪ Nhập nhanh
            </button>
            <button className="btn-secondary" onClick={exportJson} disabled={!questions.length}>
              ⇩ Xuất JSON
            </button>
            <MoreMenu
              onRestore={() =>
                setConfirm({
                  title: "Khôi phục bộ câu hỏi mẫu?",
                  message: `Toàn bộ ${questions.length} câu hiện tại sẽ được thay bằng ${SAMPLE_QUESTIONS.length} câu của bộ ôn tập mặc định.`,
                  action: () => { onChange(SAMPLE_QUESTIONS); flash("Đã khôi phục bộ câu hỏi mẫu."); },
                })
              }
              onClearAll={() =>
                setConfirm({
                  title: "Xóa tất cả câu hỏi?",
                  message: `Toàn bộ ${questions.length} câu hỏi sẽ bị xóa. Bạn nên “Xuất JSON” để sao lưu trước.`,
                  danger: true,
                  action: () => { onChange([]); flash("Đã xóa tất cả câu hỏi."); },
                })
              }
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "single", "multi", "match", "group"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                typeFilter === t ? "bg-navy-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300",
              )}
            >
              {t === "all" ? `Tất cả (${questions.length})` : `${TYPE_LABELS[t]} (${counts[t]})`}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm font-semibold text-slate-500 dark:text-slate-400">Chủ đề:</span>
          {(["all", ...TOPICS] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTopicFilter(t)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                topicFilter === t ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300",
              )}
            >
              {t === "all" ? "Tất cả" : `${t === "HST" ? "Chung" : t} (${topicCounts[t]})`}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-slate-500 dark:text-slate-400">
          {questions.length ? "Không tìm thấy câu hỏi phù hợp." : "Chưa có câu hỏi nào. Hãy thêm mới hoặc nhập nhanh."}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map(({ q, i }) => (
            <li key={q.id} className="card p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 min-w-[2rem] items-center justify-center rounded-lg bg-brand-600 px-1.5 text-sm font-bold text-white">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1">
                    <span className="inline-block rounded-md bg-navy-600/10 px-2 py-0.5 text-xs font-semibold text-navy-700 dark:text-navy-200">{TYPE_LABELS[q.type]}</span>
                    {topicsOf(q).map((tp) => (
                      <span
                        key={tp}
                        title={q.topics?.length ? "Chủ đề gán thủ công" : "Chủ đề tự nhận diện"}
                        className="inline-block rounded-md bg-brand-600/10 px-2 py-0.5 text-xs font-semibold text-brand-700 dark:text-brand-300"
                      >
                        {tp === "HST" ? "Chung" : tp}
                      </span>
                    ))}
                  </div>
                  <p className="font-semibold leading-relaxed">{q.question}</p>
                  <Summary q={q} />
                  {q.explanation && <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">💡 {q.explanation}</p>}
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <button className="btn-ghost h-10 w-10 !p-0" aria-label="Sửa" title="Sửa" onClick={() => { setDraftError(""); setDraft(toDraft(q)); }}>
                    ✎
                  </button>
                  <button
                    className="btn-ghost h-10 w-10 !p-0 hover:!bg-rose-50 hover:!text-rose-600 dark:hover:!bg-rose-500/10"
                    aria-label="Xóa"
                    title="Xóa"
                    onClick={() =>
                      setConfirm({
                        title: "Xóa câu hỏi?",
                        message: `“${q.question.slice(0, 120)}${q.question.length > 120 ? "…" : ""}”`,
                        danger: true,
                        action: () => { onChange(questions.filter((x) => x.id !== q.id)); flash("Đã xóa câu hỏi."); },
                      })
                    }
                  >
                    🗑
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!draft}
        wide
        title={draft?.id ? "Sửa câu hỏi" : "Thêm câu hỏi mới"}
        onClose={() => setDraft(null)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setDraft(null)}>Hủy</button>
            <button className="btn-primary" onClick={saveDraft}>Lưu</button>
          </>
        }
      >
        {draft && <Editor draft={draft} setDraft={(d) => { setDraft(d); setDraftError(""); }} error={draftError} />}
      </Modal>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(qs, replace) => {
          onChange(replace ? qs : [...questions, ...qs]);
          setImportOpen(false);
          flash(`Đã nhập ${qs.length} câu hỏi.`);
        }}
      />

      <Modal
        open={!!confirm}
        title={confirm?.title ?? ""}
        onClose={() => setConfirm(null)}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirm(null)}>Hủy</button>
            <button className={confirm?.danger ? "btn-danger" : "btn-primary"} onClick={() => { confirm?.action(); setConfirm(null); }}>
              Xác nhận
            </button>
          </>
        }
      >
        <p className="text-slate-600 dark:text-slate-300">{confirm?.message}</p>
      </Modal>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 animate-fade-in rounded-xl bg-slate-900 px-4 py-2.5 text-white shadow-lg dark:bg-white dark:text-slate-900" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function Summary({ q }: { q: Question }) {
  if (q.type === "single" || q.type === "multi") {
    const correct = q.type === "single" ? [q.answer] : q.answers;
    return (
      <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
        {q.options.map((o, oi) => (
          <li key={oi} className={cn(correct.includes(oi) ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-slate-600 dark:text-slate-400")}>
            {LETTERS[oi]}. {o} {correct.includes(oi) && "✓"}
          </li>
        ))}
      </ul>
    );
  }
  if (q.type === "match") {
    return (
      <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
        {q.pairs.map((p, i) => (
          <li key={i}>
            <b className="text-slate-800 dark:text-slate-200">{p.left}</b> → {p.right}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
      {q.groups.map((g, i) => (
        <li key={i}>
          <b className="text-slate-800 dark:text-slate-200">{g.name}:</b> {g.items.join("; ")}
        </li>
      ))}
    </ul>
  );
}

function Editor({ draft, setDraft, error }: { draft: Draft; setDraft: (d: Draft) => void; error: string }) {
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const choice = draft.type === "single" || draft.type === "multi";

  return (
    <div className="space-y-5">
      <div>
        <p className="label">Loại câu hỏi</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => set({ type: t, correct: t === "single" ? [draft.correct[0] ?? 0] : draft.correct })}
              className={cn(
                "rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition",
                draft.type === t ? "border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300" : "border-slate-200 dark:border-slate-700",
              )}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="q-text">Nội dung câu hỏi</label>
        <textarea id="q-text" rows={3} className="input" value={draft.question} onChange={(e) => set({ question: e.target.value })} />
      </div>

      {choice && (
        <div>
          <p className="label">
            Đáp án <span className="font-normal text-slate-500">({draft.type === "single" ? "chọn ô tròn cho đáp án đúng" : "đánh dấu tất cả đáp án đúng"})</span>
          </p>
          <div className="space-y-2">
            {draft.options.map((o, i) => {
              const on = draft.correct.includes(i);
              return (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => set({ correct: draft.type === "single" ? [i] : on ? draft.correct.filter((x) => x !== i) : [...draft.correct, i].sort() })}
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center border-2 text-sm font-bold transition",
                      draft.type === "single" ? "rounded-full" : "rounded-lg",
                      on ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-slate-500 dark:border-slate-600",
                    )}
                    aria-pressed={on}
                    title="Đáp án đúng"
                  >
                    {LETTERS[i]}
                  </button>
                  <input
                    className="input"
                    placeholder={`Đáp án ${LETTERS[i]}`}
                    value={o}
                    onChange={(e) => {
                      const opts = draft.options.slice();
                      opts[i] = e.target.value;
                      set({ options: opts });
                    }}
                  />
                  <button
                    type="button"
                    className="btn-ghost h-10 w-10 shrink-0 !p-0"
                    disabled={draft.options.length <= MIN_OPTIONS}
                    onClick={() =>
                      set({
                        options: draft.options.filter((_, k) => k !== i),
                        correct: draft.correct.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)),
                      })
                    }
                    aria-label="Xóa đáp án"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
          {draft.options.length < MAX_OPTIONS && (
            <button type="button" className="btn-ghost mt-2 !px-3 !py-2 text-sm" onClick={() => set({ options: [...draft.options, ""] })}>
              + Thêm đáp án
            </button>
          )}
        </div>
      )}

      {draft.type === "match" && (
        <div>
          <p className="label">Các cặp ghép đúng</p>
          <div className="space-y-2">
            {draft.pairs.map((p, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
                <input
                  className="input"
                  placeholder={`Vế trái ${i + 1}`}
                  value={p.left}
                  onChange={(e) => set({ pairs: draft.pairs.map((x, k) => (k === i ? { ...x, left: e.target.value } : x)) })}
                />
                <span className="text-slate-400">→</span>
                <input
                  className="input"
                  placeholder={`Vế phải ${i + 1}`}
                  value={p.right}
                  onChange={(e) => set({ pairs: draft.pairs.map((x, k) => (k === i ? { ...x, right: e.target.value } : x)) })}
                />
                <button
                  type="button"
                  className="btn-ghost h-10 w-10 !p-0"
                  disabled={draft.pairs.length <= 2}
                  onClick={() => set({ pairs: draft.pairs.filter((_, k) => k !== i) })}
                  aria-label="Xóa cặp"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          {draft.pairs.length < MAX_OPTIONS && (
            <button type="button" className="btn-ghost mt-2 !px-3 !py-2 text-sm" onClick={() => set({ pairs: [...draft.pairs, { left: "", right: "" }] })}>
              + Thêm cặp
            </button>
          )}
          <p className="mt-2 text-xs text-slate-500">Khi làm bài, vế phải sẽ được xáo trộn để người làm tự ghép.</p>
        </div>
      )}

      {draft.type === "group" && (
        <div>
          <p className="label">Các nhóm và mục thuộc nhóm</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {draft.groups.map((g, i) => (
              <div key={i} className="rounded-xl border-2 border-slate-200 p-3 dark:border-slate-700">
                <div className="mb-2 flex gap-2">
                  <input
                    className="input"
                    placeholder={`Tên nhóm ${i + 1}`}
                    value={g.name}
                    onChange={(e) => set({ groups: draft.groups.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })}
                  />
                  <button
                    type="button"
                    className="btn-ghost h-11 w-11 shrink-0 !p-0"
                    disabled={draft.groups.length <= 2}
                    onClick={() => set({ groups: draft.groups.filter((_, k) => k !== i) })}
                    aria-label="Xóa nhóm"
                  >
                    ✕
                  </button>
                </div>
                <textarea
                  rows={4}
                  className="input text-sm"
                  placeholder="Mỗi dòng một mục"
                  value={g.itemsText}
                  onChange={(e) => set({ groups: draft.groups.map((x, k) => (k === i ? { ...x, itemsText: e.target.value } : x)) })}
                />
              </div>
            ))}
          </div>
          {draft.groups.length < 4 && (
            <button type="button" className="btn-ghost mt-2 !px-3 !py-2 text-sm" onClick={() => set({ groups: [...draft.groups, { name: "", itemsText: "" }] })}>
              + Thêm nhóm
            </button>
          )}
        </div>
      )}

      <div>
        <label className="label" htmlFor="q-exp">Giải thích đáp án đúng</label>
        <textarea id="q-exp" rows={3} className="input" value={draft.explanation} onChange={(e) => set({ explanation: e.target.value })} />
      </div>
      <div>
        <p className="label">Chủ đề (bỏ trống = tự nhận diện theo nội dung)</p>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((tp) => {
            const on = draft.topics.includes(tp);
            return (
              <button
                key={tp}
                type="button"
                aria-pressed={on}
                onClick={() => set({ topics: on ? draft.topics.filter((x) => x !== tp) : TOPICS.filter((x) => x === tp || draft.topics.includes(x)) })}
                className={cn("topic-chip !px-3 !py-1.5", on ? "topic-chip-on" : "topic-chip-off")}
              >
                {tp !== "HST" && <b>{tp}</b>} {TOPIC_LABELS[tp]}
              </button>
            );
          })}
        </div>
      </div>
      {error && <p className="font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

function MoreMenu({ onRestore, onClearAll }: { onRestore: () => void; onClearAll: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button className="btn-secondary" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu">
        ⋯
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="card absolute right-0 z-20 mt-2 w-60 overflow-hidden p-1" role="menu">
            <button role="menuitem" className="w-full rounded-lg px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => { setOpen(false); onRestore(); }}>
              ↺ Khôi phục bộ câu hỏi mẫu
            </button>
            <button role="menuitem" className="w-full rounded-lg px-3 py-2.5 text-left text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" onClick={() => { setOpen(false); onClearAll(); }}>
              🗑 Xóa tất cả câu hỏi
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ImportModal({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (qs: Question[], replace: boolean) => void }) {
  const [format, setFormat] = useState<"text" | "json">("json");
  const [text, setText] = useState("");
  const [replace, setReplace] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const parse = (t = text, f = format) => (t.trim() ? (f === "json" ? parseJsonQuestions(t) : parseTextQuestions(t)) : null);

  const onFile = async (file: File) => {
    const content = await file.text();
    const f = file.name.toLowerCase().endsWith(".json") ? "json" : "text";
    setFormat(f);
    setText(content);
    setResult(parse(content, f));
  };

  const close = () => {
    setText("");
    setResult(null);
    onClose();
  };

  const byType = result
    ? (Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => [t, result.questions.filter((q) => q.type === t).length] as const).filter(([, n]) => n > 0)
    : [];

  return (
    <Modal
      open={open}
      wide
      title="Nhập nhanh câu hỏi"
      onClose={close}
      footer={
        <>
          <button className="btn-secondary" onClick={close}>Hủy</button>
          <button
            className="btn-primary"
            disabled={!result?.questions.length}
            onClick={() => {
              if (!result?.questions.length) return;
              onImport(result.questions, replace);
              setText("");
              setResult(null);
            }}
          >
            Nhập {result?.questions.length ?? 0} câu
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(["json", "text"] as const).map((f) => (
              <button
                key={f}
                className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", format === f ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-500 dark:text-slate-400")}
                onClick={() => { setFormat(f); setResult(parse(text, f)); }}
              >
                {f === "text" ? "Văn bản" : "JSON"}
              </button>
            ))}
          </div>
          <button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => { const t = format === "json" ? JSON_TEMPLATE : TEXT_TEMPLATE; setText(t); setResult(parse(t)); }}>
            Chèn mẫu
          </button>
          <label className="btn-ghost cursor-pointer !px-3 !py-1.5 text-sm">
            📂 Chọn tệp (.json, .txt)
            <input type="file" accept=".txt,.json,text/plain,application/json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ""; }} />
          </label>
        </div>

        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {format === "text" ? (
            <>
              Hỗ trợ câu <b>một đáp án</b> và <b>nhiều đáp án</b>: mỗi câu bắt đầu bằng <code>Câu 1:</code>, các dòng <code>A.</code>–<code>H.</code>, dòng <code>Đáp án: B</code> (nhiều đáp án: <code>Đáp án: A, C</code>) và tùy chọn <code>Giải thích: ...</code>. Câu ghép cặp / phân nhóm hãy dùng JSON.
            </>
          ) : (
            <>
              Mảng câu hỏi. Mỗi câu có <code>question</code>, <code>explanation</code> và tùy loại: <code>options</code> + <code>answer</code> (một đáp án) · <code>&quot;type&quot;: &quot;multi&quot;</code> + <code>answers</code> · <code>&quot;type&quot;: &quot;match&quot;</code> + <code>pairs</code> · <code>&quot;type&quot;: &quot;group&quot;</code> + <code>groups</code>. Tùy chọn <code>&quot;topics&quot;: [&quot;TCB&quot;, &quot;OM&quot;, &quot;MAG&quot;]</code> để gán chủ đề (bỏ trống thì app tự nhận diện). Bấm “Chèn mẫu” để xem ví dụ.
            </>
          )}
        </p>

        <textarea
          rows={12}
          className="input font-mono text-xs leading-relaxed"
          placeholder={format === "json" ? JSON_TEMPLATE : TEXT_TEMPLATE}
          value={text}
          onChange={(e) => { setText(e.target.value); setResult(parse(e.target.value)); }}
        />

        {result && (
          <div className="space-y-2 text-sm">
            <p className={result.questions.length ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-slate-500"}>
              ✓ Đọc được {result.questions.length} câu hợp lệ
              {byType.length > 0 && ` (${byType.map(([t, n]) => `${TYPE_LABELS[t]}: ${n}`).join(", ")})`}.
            </p>
            {result.errors.length > 0 && (
              <ul className="max-h-28 list-inside list-disc overflow-y-auto rounded-lg bg-rose-50 p-3 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                {result.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            )}
          </div>
        )}

        <label className="flex items-center gap-2">
          <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="h-5 w-5 accent-brand-600" />
          Thay thế toàn bộ bộ câu hỏi hiện tại (mặc định: thêm vào cuối)
        </label>
      </div>
    </Modal>
  );
}
