"use client";

import { useMemo, useState } from "react";
import Modal from "./Modal";
import { SAMPLE_QUESTIONS } from "@/lib/questions";
import { LETTERS, type Options, type Question } from "@/lib/types";
import {
  JSON_TEMPLATE,
  TEXT_TEMPLATE,
  cn,
  parseJsonQuestions,
  parseTextQuestions,
  uid,
  type ImportResult,
} from "@/lib/utils";

interface Props {
  questions: Question[];
  onChange: (qs: Question[]) => void;
  onBack: () => void;
}

type Draft = { id: string | null; question: string; options: Options; answer: number; explanation: string };
const emptyDraft = (): Draft => ({ id: null, question: "", options: ["", "", "", ""], answer: 0, explanation: "" });

type Confirm = { title: string; message: string; action: () => void; danger?: boolean } | null;

export default function QuestionManager({ questions, onChange, onBack }: Props) {
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [toast, setToast] = useState("");

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2500);
  };

  const filtered = useMemo(() => {
    const t = search.trim().toLowerCase();
    return questions
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => !t || q.question.toLowerCase().includes(t) || q.options.some((o) => o.toLowerCase().includes(t)));
  }, [questions, search]);

  const saveDraft = () => {
    if (!draft) return;
    const question = draft.question.trim();
    const options = draft.options.map((o) => o.trim()) as Options;
    if (!question) return setDraftError("Vui lòng nhập nội dung câu hỏi.");
    if (options.some((o) => !o)) return setDraftError("Vui lòng nhập đủ 4 đáp án.");
    if (new Set(options.map((o) => o.toLowerCase())).size < 4) return setDraftError("Các đáp án không được trùng nhau.");
    const q: Question = { id: draft.id ?? uid(), question, options, answer: draft.answer, explanation: draft.explanation.trim() };
    if (draft.id) onChange(questions.map((x) => (x.id === draft.id ? q : x)));
    else onChange([...questions, q]);
    flash(draft.id ? "Đã cập nhật câu hỏi." : "Đã thêm câu hỏi mới.");
    setDraft(null);
  };

  const exportJson = () => {
    const data = questions.map(({ question, options, answer, explanation }) => ({
      question,
      options,
      answer: LETTERS[answer],
      explanation,
    }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bo-cau-hoi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-4xl animate-fade-in">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button className="btn-ghost h-10 w-10 !p-0" onClick={onBack} aria-label="Quay lại">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold sm:text-2xl">Quản lý bộ câu hỏi</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{questions.length} câu · lưu tự động trên trình duyệt này</p>
        </div>
      </div>

      <div className="card mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <input className="input sm:max-w-xs" placeholder="🔍 Tìm câu hỏi..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="flex flex-1 flex-wrap gap-2 sm:justify-end">
          <button className="btn-primary" onClick={() => { setDraftError(""); setDraft(emptyDraft()); }}>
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
                message: `Toàn bộ ${questions.length} câu hiện tại sẽ được thay bằng ${SAMPLE_QUESTIONS.length} câu mẫu về hệ sinh thái.`,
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

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-slate-500 dark:text-slate-400">
          {questions.length ? "Không tìm thấy câu hỏi phù hợp." : "Chưa có câu hỏi nào. Hãy thêm mới hoặc nhập nhanh."}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map(({ q, i }) => (
            <li key={q.id} className="card p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 min-w-[1.75rem] items-center justify-center rounded-lg bg-slate-100 px-1.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-relaxed">{q.question}</p>
                  <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                    {q.options.map((o, oi) => (
                      <li key={oi} className={cn(oi === q.answer ? "font-medium text-emerald-700 dark:text-emerald-400" : "text-slate-600 dark:text-slate-400")}>
                        {LETTERS[oi]}. {o} {oi === q.answer && "✓"}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">💡 {q.explanation}</p>}
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <button
                    className="btn-ghost h-9 w-9 !p-0"
                    aria-label="Sửa"
                    title="Sửa"
                    onClick={() => { setDraftError(""); setDraft({ id: q.id, question: q.question, options: [...q.options] as Options, answer: q.answer, explanation: q.explanation }); }}
                  >
                    ✎
                  </button>
                  <button
                    className="btn-ghost h-9 w-9 !p-0 hover:!bg-rose-50 hover:!text-rose-600 dark:hover:!bg-rose-500/10"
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

      {/* Thêm / sửa */}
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
        {draft && (
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="q-text">Nội dung câu hỏi</label>
              <textarea id="q-text" rows={3} className="input" value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} />
            </div>
            <div>
              <p className="label">Đáp án (chọn ô tròn cho đáp án đúng)</p>
              <div className="space-y-2">
                {draft.options.map((o, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <label className={cn("flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 text-sm font-bold transition",
                      draft.answer === i ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-200 text-slate-500 dark:border-slate-700")}>
                      <input type="radio" name="correct" className="sr-only" checked={draft.answer === i} onChange={() => setDraft({ ...draft, answer: i })} />
                      {LETTERS[i]}
                    </label>
                    <input
                      className="input"
                      placeholder={`Đáp án ${LETTERS[i]}`}
                      value={o}
                      onChange={(e) => {
                        const opts = [...draft.options] as Options;
                        opts[i] = e.target.value;
                        setDraft({ ...draft, options: opts });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="q-exp">Giải thích (không bắt buộc)</label>
              <textarea id="q-exp" rows={3} className="input" value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
            </div>
            {draftError && <p className="text-sm text-rose-600 dark:text-rose-400">{draftError}</p>}
          </div>
        )}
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
        <p className="text-sm text-slate-600 dark:text-slate-300">{confirm?.message}</p>
      </Modal>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 animate-fade-in rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-white dark:text-slate-900" role="status">
          {toast}
        </div>
      )}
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
          <div className="card absolute right-0 z-20 mt-2 w-56 overflow-hidden p-1" role="menu">
            <button role="menuitem" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => { setOpen(false); onRestore(); }}>
              ↺ Khôi phục bộ câu hỏi mẫu
            </button>
            <button role="menuitem" className="w-full rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" onClick={() => { setOpen(false); onClearAll(); }}>
              🗑 Xóa tất cả câu hỏi
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ImportModal({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (qs: Question[], replace: boolean) => void }) {
  const [format, setFormat] = useState<"text" | "json">("text");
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
            {(["text", "json"] as const).map((f) => (
              <button
                key={f}
                className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", format === f ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-500 dark:text-slate-400")}
                onClick={() => { setFormat(f); setResult(parse(text, f)); }}
              >
                {f === "text" ? "Văn bản" : "JSON"}
              </button>
            ))}
          </div>
          <button className="btn-ghost !py-1.5 text-xs" onClick={() => { const t = format === "json" ? JSON_TEMPLATE : TEXT_TEMPLATE; setText(t); setResult(parse(t)); }}>
            Chèn mẫu
          </button>
          <label className="btn-ghost cursor-pointer !py-1.5 text-xs">
            📂 Chọn tệp (.txt, .json)
            <input type="file" accept=".txt,.json,text/plain,application/json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ""; }} />
          </label>
        </div>

        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {format === "text" ? (
            <>Mỗi câu bắt đầu bằng <code>Câu 1:</code>, tiếp theo 4 dòng <code>A.</code> <code>B.</code> <code>C.</code> <code>D.</code>, dòng <code>Đáp án: B</code> (hoặc thêm <code>*</code> trước đáp án đúng) và tùy chọn <code>Giải thích: ...</code></>
          ) : (
            <>Mảng các object gồm <code>question</code>, <code>options</code> (4 phần tử), <code>answer</code> (&quot;A&quot;–&quot;D&quot; hoặc 0–3) và <code>explanation</code>.</>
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
            <p className={result.questions.length ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500"}>
              ✓ Đọc được {result.questions.length} câu hợp lệ.
            </p>
            {result.errors.length > 0 && (
              <ul className="max-h-28 list-inside list-disc overflow-y-auto rounded-lg bg-rose-50 p-3 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                {result.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            )}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
          Thay thế toàn bộ bộ câu hỏi hiện tại (mặc định: thêm vào cuối)
        </label>
      </div>
    </Modal>
  );
}
