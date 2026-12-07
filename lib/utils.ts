import type { AttemptQuestion, Options, Question, QuizSession, QuizSettings } from "./types";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function uid(prefix = "q") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Fisher–Yates */
export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function formatTime(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function isValidQuestion(q: unknown): q is Question {
  if (!q || typeof q !== "object") return false;
  const o = q as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.question === "string" &&
    o.question.trim().length > 0 &&
    Array.isArray(o.options) &&
    o.options.length === 4 &&
    o.options.every((x) => typeof x === "string" && x.trim().length > 0) &&
    typeof o.answer === "number" &&
    o.answer >= 0 &&
    o.answer <= 3 &&
    typeof o.explanation === "string"
  );
}

export function createSession(bank: Question[], settings: QuizSettings): QuizSession {
  const ordered = settings.shuffleQuestions ? shuffle(bank) : bank.slice();
  const questions: AttemptQuestion[] = ordered.map((q) => {
    if (!settings.shuffleOptions) return { ...q, sourceId: q.id };
    const order = shuffle([0, 1, 2, 3]);
    return {
      ...q,
      sourceId: q.id,
      options: order.map((i) => q.options[i]) as Options,
      answer: order.indexOf(q.answer),
    };
  });
  const now = Date.now();
  return {
    settings,
    questions,
    answers: questions.map(() => null),
    flags: questions.map(() => false),
    current: 0,
    startedAt: now,
    endsAt: now + settings.durationMin * 60_000,
    finishedAt: null,
  };
}

export function scoreSession(s: QuizSession) {
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  s.questions.forEach((q, i) => {
    const a = s.answers[i];
    if (a === null) blank++;
    else if (a === q.answer) correct++;
    else wrong++;
  });
  const total = s.questions.length;
  const score10 = total ? Math.round((correct / total) * 100) / 10 : 0;
  return { correct, wrong, blank, total, score10, percent: total ? Math.round((correct / total) * 100) : 0 };
}

/* ---------------- Nhập câu hỏi ---------------- */

export interface ImportResult {
  questions: Question[];
  errors: string[];
}

function letterToIndex(v: unknown): number | null {
  if (typeof v === "number" && Number.isInteger(v)) {
    if (v >= 0 && v <= 3) return v;
    if (v >= 1 && v <= 4) return v - 1;
    return null;
  }
  if (typeof v === "string") {
    const t = v.trim().toUpperCase();
    const i = ["A", "B", "C", "D"].indexOf(t.charAt(0));
    if (i >= 0 && t.length === 1) return i;
    if (/^[0-3]$/.test(t)) return Number(t);
  }
  return null;
}

/**
 * Nhận JSON dạng mảng:
 * [{ "question": "...", "options": ["..","..","..",".."], "answer": "B" | 1, "explanation": "..." }]
 * Hoặc options dạng object { "A": "...", "B": "...", ... }.
 */
export function parseJsonQuestions(text: string): ImportResult {
  const errors: string[] = [];
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { questions: [], errors: [`JSON không hợp lệ: ${(e as Error).message}`] };
  }
  if (data && typeof data === "object" && !Array.isArray(data) && Array.isArray((data as { questions?: unknown }).questions)) {
    data = (data as { questions: unknown[] }).questions;
  }
  if (!Array.isArray(data)) return { questions: [], errors: ["Dữ liệu phải là một mảng câu hỏi."] };

  const questions: Question[] = [];
  data.forEach((raw, idx) => {
    const n = idx + 1;
    if (!raw || typeof raw !== "object") {
      errors.push(`Mục ${n}: không phải object.`);
      return;
    }
    const o = raw as Record<string, unknown>;
    const question = String(o.question ?? o.q ?? "").trim();
    let opts: unknown = o.options ?? o.choices;
    if (opts && typeof opts === "object" && !Array.isArray(opts)) {
      const m = opts as Record<string, unknown>;
      opts = ["A", "B", "C", "D"].map((k) => m[k] ?? m[k.toLowerCase()]);
    }
    const options = Array.isArray(opts) ? opts.map((x) => String(x ?? "").trim()) : [];
    const answer = letterToIndex(o.answer ?? o.correct);
    if (!question) return void errors.push(`Mục ${n}: thiếu nội dung câu hỏi.`);
    if (options.length !== 4 || options.some((x) => !x)) return void errors.push(`Mục ${n}: cần đúng 4 đáp án.`);
    if (answer === null) return void errors.push(`Mục ${n}: đáp án đúng không hợp lệ (dùng A–D).`);
    questions.push({
      id: uid(),
      question,
      options: options as Options,
      answer,
      explanation: String(o.explanation ?? o.explain ?? "").trim(),
    });
  });
  return { questions, errors };
}

/**
 * Định dạng văn bản:
 *   Câu 1: Nội dung câu hỏi
 *   A. ...
 *   B. ...
 *   C. ...
 *   D. ...
 *   Đáp án: B
 *   Giải thích: ...
 * Có thể đánh dấu đáp án đúng bằng dấu * ở đầu dòng (vd: "*B. ...").
 */
export function parseTextQuestions(text: string): ImportResult {
  const errors: string[] = [];
  const questions: Question[] = [];
  const lines = text.replace(/\r/g, "").split("\n");

  type Draft = { question: string; options: string[]; answer: number | null; explanation: string; line: number; field: "q" | "opt" | "exp" };
  let d: Draft | null = null;

  const flush = () => {
    if (!d) return;
    const label = `Câu bắt đầu ở dòng ${d.line}`;
    const q = d.question.trim();
    const opts = d.options.map((x) => x.trim());
    if (!q) errors.push(`${label}: thiếu nội dung câu hỏi.`);
    else if (opts.length !== 4 || opts.some((x) => !x)) errors.push(`${label}: cần đủ 4 đáp án A–D.`);
    else if (d.answer === null) errors.push(`${label}: chưa có "Đáp án: X".`);
    else questions.push({ id: uid(), question: q, options: opts as Options, answer: d.answer, explanation: d.explanation.trim() });
    d = null;
  };

  const qStart = /^\s*(?:câu(?:\s*hỏi)?|cau(?:\s*hoi)?|question)\s*\d*\s*[:.)\-]\s*(.*)$/i;
  const numStart = /^\s*\d+\s*[:.)]\s*(.+)$/;
  const optRe = /^\s*(\*)?\s*([A-Da-d])\s*[.)/:]\s*(.*)$/;
  const ansRe = /^\s*(?:đáp án|dap an|answer|đ\/a)\s*(?:đúng|dung)?\s*[:\-=]?\s*\(?([A-Da-d1-4])\)?(?![\p{L}\d])/iu;
  const expRe = /^\s*(?:giải thích|giai thich|explanation|lời giải|hướng dẫn)\s*[:\-]?\s*(.*)$/i;

  let prevBlank = true;
  lines.forEach((line, i) => {
    const ln = i + 1;
    if (!line.trim()) {
      prevBlank = true;
      return;
    }
    const wasBlank = prevBlank;
    prevBlank = false;

    const mq = line.match(qStart);
    const mn = mq ? null : line.match(numStart);
    const canNumStart = !d || (d.options.length >= 4 && (d.field !== "exp" || wasBlank));
    const start = mq ?? (mn && canNumStart ? mn : null);
    if (start || !d) {
      flush();
      d = { question: start ? start[1] ?? "" : line.trim(), options: [], answer: null, explanation: "", line: ln, field: "q" };
      return;
    }

    let m: RegExpMatchArray | null;
    if ((m = line.match(ansRe))) {
      d.answer = /[1-4]/.test(m[1]) ? Number(m[1]) - 1 : letterToIndex(m[1]);
      d.field = "opt";
      return;
    }
    if ((m = line.match(expRe))) {
      d.explanation = m[1];
      d.field = "exp";
      return;
    }
    if (d.field !== "exp" && (m = line.match(optRe))) {
      const idx = m[2].toUpperCase().charCodeAt(0) - 65;
      if (idx === d.options.length) {
        d.options.push(m[3]);
        if (m[1]) d.answer = idx;
        d.field = "opt";
        return;
      }
    }
    // dòng nối tiếp
    if (d.field === "exp") d.explanation += "\n" + line.trim();
    else if (d.field === "q") d.question += " " + line.trim();
    else if (d.options.length) d.options[d.options.length - 1] += " " + line.trim();
  });
  flush();

  if (!questions.length && !errors.length) errors.push("Không tìm thấy câu hỏi nào.");
  return { questions, errors };
}

export const TEXT_TEMPLATE = `Câu 1: Sinh vật nào sau đây là sinh vật sản xuất?
A. Nấm rơm
B. Cây ngô
C. Con bò
D. Vi khuẩn lactic
Đáp án: B
Giải thích: Cây ngô quang hợp tổng hợp chất hữu cơ từ chất vô cơ.

Câu 2: Quan hệ giữa cây tầm gửi và cây thân gỗ là
A. Cộng sinh
B. Hội sinh
*C. Kí sinh – nửa kí sinh
D. Hợp tác
Giải thích: Dấu * đánh dấu đáp án đúng (thay cho dòng "Đáp án").`;

export const JSON_TEMPLATE = `[
  {
    "question": "Sinh vật nào sau đây là sinh vật sản xuất?",
    "options": ["Nấm rơm", "Cây ngô", "Con bò", "Vi khuẩn lactic"],
    "answer": "B",
    "explanation": "Cây ngô quang hợp tổng hợp chất hữu cơ từ chất vô cơ."
  }
]`;
