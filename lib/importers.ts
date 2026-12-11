import { normalizeQuestion } from "./quiz";
import { LETTERS, type Question } from "./types";
import { uid } from "./utils";

export interface ImportResult {
  questions: Question[];
  errors: string[];
}

/** "B" → 1, 2 → 2 (chỉ số 0-based nếu là số) */
function letterToIndex(v: unknown): number | null {
  if (typeof v === "number" && Number.isInteger(v) && v >= 0) return v;
  if (typeof v === "string") {
    const t = v.trim().toUpperCase();
    if (/^[A-H]$/.test(t)) return t.charCodeAt(0) - 65;
    if (/^\d+$/.test(t)) return Number(t);
  }
  return null;
}

/** "A, C" | "A - B" | "AC" | ["A","C"] | [0,2] → [0,2] */
function lettersToIndexes(v: unknown): number[] | null {
  if (Array.isArray(v)) {
    const r = v.map(letterToIndex);
    return r.every((x): x is number => x !== null) ? r : null;
  }
  if (typeof v === "string") {
    const letters = v.toUpperCase().match(/[A-H]/g);
    return letters ? letters.map((l) => l.charCodeAt(0) - 65) : null;
  }
  return null;
}

/**
 * Nhận JSON là mảng câu hỏi (hoặc { questions: [...] }). Hỗ trợ:
 *  - Một đáp án:   { "question", "options": [...], "answer": "B", "explanation" }
 *  - Nhiều đáp án: { "type": "multi", "question", "options": [...], "answers": ["A","C"], ... }
 *                  (hoặc "answer": "A, C")
 *  - Ghép cặp:     { "type": "match", "question", "pairs": [{ "left", "right" }], ... }
 *  - Phân nhóm:    { "type": "group", "question", "groups": [{ "name", "items": [...] }], ... }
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
    if (!raw || typeof raw !== "object") return void errors.push(`Mục ${n}: không phải object.`);
    const o = raw as Record<string, unknown>;
    const base = { id: uid(), question: o.question ?? o.q, explanation: o.explanation ?? o.explain ?? "", topics: o.topics ?? o.topic ?? o.company };

    let type = typeof o.type === "string" ? o.type.trim().toLowerCase() : "";
    if (!type) {
      if (Array.isArray(o.pairs) || (o.pairs && typeof o.pairs === "object")) type = "match";
      else if (Array.isArray(o.groups) || (o.groups && typeof o.groups === "object")) type = "group";
      else if (o.answers !== undefined) type = "multi";
      else if (typeof o.answer === "string" && (o.answer.toUpperCase().match(/[A-H]/g)?.length ?? 0) > 1) type = "multi";
      else if (Array.isArray(o.answer)) type = "multi";
      else type = "single";
    }

    let candidate: Record<string, unknown>;
    if (type === "single" || type === "multi") {
      let opts: unknown = o.options ?? o.choices;
      if (opts && typeof opts === "object" && !Array.isArray(opts)) {
        const m = opts as Record<string, unknown>;
        opts = LETTERS.map((k) => m[k] ?? m[k.toLowerCase()]).filter((x) => x !== undefined);
      }
      const options = Array.isArray(opts) ? opts : [];
      if (type === "single") {
        candidate = { ...base, type, options, answer: letterToIndex(o.answer ?? o.correct) };
      } else {
        candidate = { ...base, type, options, answers: lettersToIndexes(o.answers ?? o.answer ?? o.correct) ?? [] };
      }
    } else if (type === "match") {
      let pairs: unknown = o.pairs;
      if (pairs && typeof pairs === "object" && !Array.isArray(pairs)) {
        pairs = Object.entries(pairs as Record<string, unknown>).map(([left, right]) => ({ left, right }));
      }
      if (Array.isArray(pairs)) pairs = pairs.map((p) => (Array.isArray(p) ? { left: p[0], right: p[1] } : p));
      candidate = { ...base, type, pairs };
    } else if (type === "group") {
      let groups: unknown = o.groups;
      if (groups && typeof groups === "object" && !Array.isArray(groups)) {
        groups = Object.entries(groups as Record<string, unknown>).map(([name, items]) => ({ name, items }));
      }
      candidate = { ...base, type, groups };
    } else {
      return void errors.push(`Mục ${n}: loại câu hỏi "${type}" không hỗ trợ.`);
    }

    const res = normalizeQuestion(candidate);
    if ("error" in res) errors.push(`Mục ${n}: ${res.error}.`);
    else questions.push(res.q);
  });
  return { questions, errors };
}

/**
 * Định dạng văn bản (một đáp án hoặc nhiều đáp án):
 *   Câu 1: Nội dung câu hỏi
 *   A. ...
 *   B. ...      (2–8 đáp án A–H)
 *   Đáp án: B   (nhiều đáp án: "Đáp án: A, C")
 *   Giải thích: ...
 * Có thể đánh dấu đáp án đúng bằng dấu * ở đầu dòng.
 */
export function parseTextQuestions(text: string): ImportResult {
  const errors: string[] = [];
  const questions: Question[] = [];
  const lines = text.replace(/\r/g, "").split("\n");

  type Draft = { question: string; options: string[]; answers: number[]; explanation: string; line: number; field: "q" | "opt" | "exp" };
  let d: Draft | null = null;

  const flush = () => {
    if (!d) return;
    const label = `Câu bắt đầu ở dòng ${d.line}`;
    if (!d.answers.length) {
      errors.push(`${label}: chưa có "Đáp án: X".`);
    } else {
      const answers = Array.from(new Set(d.answers));
      const res = normalizeQuestion(
        answers.length > 1
          ? { id: uid(), type: "multi", question: d.question, options: d.options, answers, explanation: d.explanation }
          : { id: uid(), type: "single", question: d.question, options: d.options, answer: answers[0], explanation: d.explanation },
      );
      if ("error" in res) errors.push(`${label}: ${res.error}.`);
      else questions.push(res.q);
    }
    d = null;
  };

  const qStart = /^\s*(?:câu(?:\s*hỏi)?|cau(?:\s*hoi)?|question)\s*\d*\s*[:.)\-]\s*(.*)$/i;
  const numStart = /^\s*\d+\s*[:.)]\s*(.+)$/;
  const optRe = /^\s*(\*)?\s*([A-Ha-h])\s*[.)/:]\s*(.*)$/;
  const ansRe = /^\s*(?:đáp án|dap an|answer|đ\/a)\s*(?:đúng|dung)?\s*[:\-=]?\s*(.+)$/iu;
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
    const canNumStart = !d || (d.options.length >= 2 && (d.field !== "exp" || wasBlank));
    const start = mq ?? (mn && canNumStart ? mn : null);
    if (start || !d) {
      flush();
      d = { question: start ? start[1] ?? "" : line.trim(), options: [], answers: [], explanation: "", line: ln, field: "q" };
      return;
    }

    let m: RegExpMatchArray | null;
    if ((m = line.match(ansRe))) {
      const head = m[1].trim().toUpperCase().match(/^([A-H](?:\s*(?:,|;|-|&|\/|\+|VÀ)?\s*[A-H])*)(?=$|[\s.,;:)])/u);
      const parsed = head ? (head[1].match(/[A-H]/g) ?? []).map((l) => l.charCodeAt(0) - 65) : [];
      const digits = parsed.length ? [] : (m[1].match(/^[\s,;\-]*([1-8](?:\s*[,;\-]\s*[1-8])*)/)?.[1].match(/[1-8]/g) ?? []).map((x) => Number(x) - 1);
      d.answers = parsed.length ? parsed : digits;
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
        if (m[1]) d.answers.push(idx);
        d.field = "opt";
        return;
      }
    }
    if (d.field === "exp") d.explanation += "\n" + line.trim();
    else if (d.field === "q") d.question += " " + line.trim();
    else if (d.options.length) d.options[d.options.length - 1] += " " + line.trim();
  });
  flush();

  if (!questions.length && !errors.length) errors.push("Không tìm thấy câu hỏi nào.");
  return { questions, errors };
}

/** Xuất ra JSON dễ đọc (đáp án dạng chữ cái). */
export function exportQuestions(qs: Question[]) {
  return qs.map((q) => {
    const tp = q.topics && q.topics.length ? { topics: q.topics } : {};
    switch (q.type) {
      case "single":
        return { question: q.question, options: q.options, answer: LETTERS[q.answer], explanation: q.explanation, ...tp };
      case "multi":
        return { type: "multi", question: q.question, options: q.options, answers: q.answers.map((a) => LETTERS[a]), explanation: q.explanation, ...tp };
      case "match":
        return { type: "match", question: q.question, pairs: q.pairs, explanation: q.explanation, ...tp };
      case "group":
        return { type: "group", question: q.question, groups: q.groups, explanation: q.explanation, ...tp };
    }
  });
}

export const TEXT_TEMPLATE = `Câu 1: Sinh vật nào sau đây là sinh vật sản xuất?
A. Nấm rơm
B. Cây ngô
C. Con bò
D. Vi khuẩn lactic
Đáp án: B
Giải thích: Cây ngô quang hợp tổng hợp chất hữu cơ từ chất vô cơ.

Câu 2: Những yếu tố nào thuộc thành phần vô sinh? (Chọn 2 đáp án)
A. Ánh sáng
B. Nấm
C. Độ ẩm
D. Giun đất
Đáp án: A, C
Giải thích: Ánh sáng và độ ẩm là nhân tố vô sinh; nấm, giun đất là sinh vật.`;

export const JSON_TEMPLATE = `[
  {
    "question": "Sinh vật nào sau đây là sinh vật sản xuất?",
    "options": ["Nấm rơm", "Cây ngô", "Con bò", "Vi khuẩn lactic"],
    "answer": "B",
    "explanation": "Cây ngô quang hợp tổng hợp chất hữu cơ."
  },
  {
    "type": "multi",
    "question": "Những yếu tố nào thuộc thành phần vô sinh? (Chọn 2 đáp án)",
    "options": ["Ánh sáng", "Nấm", "Độ ẩm", "Giun đất"],
    "answers": ["A", "C"],
    "explanation": "Ánh sáng và độ ẩm là nhân tố vô sinh."
  },
  {
    "type": "match",
    "question": "Ghép sinh vật với vai trò trong hệ sinh thái",
    "pairs": [
      { "left": "Cỏ", "right": "Sinh vật sản xuất" },
      { "left": "Châu chấu", "right": "Sinh vật tiêu thụ" },
      { "left": "Nấm hoại sinh", "right": "Sinh vật phân giải" }
    ],
    "explanation": "Cỏ quang hợp; châu chấu ăn cỏ; nấm phân giải xác hữu cơ."
  },
  {
    "type": "group",
    "question": "Xếp các hệ sinh thái vào đúng nhóm",
    "groups": [
      { "name": "Tự nhiên", "items": ["Rạn san hô", "Rừng mưa nhiệt đới"] },
      { "name": "Nhân tạo", "items": ["Đồng ruộng", "Ao nuôi cá"] }
    ],
    "explanation": "Hệ sinh thái nhân tạo do con người tạo ra và duy trì."
  }
]`;
