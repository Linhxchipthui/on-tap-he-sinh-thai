import {
  MAX_OPTIONS,
  MIN_OPTIONS,
  type Answer,
  type AttemptQuestion,
  type Question,
  type QuizSession,
  type QuizSettings,
  type ResultMark,
} from "./types";
import { filterByTopics, parseTopics } from "./topics";
import { shuffle, uid } from "./utils";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const hasDupes = (arr: string[]) => new Set(arr.map((x) => x.toLowerCase())).size !== arr.length;

/**
 * Kiểm tra & chuẩn hóa một câu hỏi (kể cả dữ liệu cũ chưa có `type`).
 * Trả về câu hỏi hợp lệ hoặc thông báo lỗi.
 */
export function normalizeQuestion(raw: unknown): { q: Question } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "không phải object" };
  const o = raw as Record<string, unknown>;
  const id = str(o.id) || uid();
  const question = str(o.question);
  const explanation = str(o.explanation);
  if (!question) return { error: "thiếu nội dung câu hỏi" };
  const type = str(o.type) || "single";
  const topics = parseTopics(o.topics ?? o.topic ?? o.company);
  const base = { id, question, explanation, ...(topics.length ? { topics } : {}) };

  if (type === "single" || type === "multi") {
    const options = Array.isArray(o.options) ? o.options.map(str) : [];
    if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) return { error: `cần ${MIN_OPTIONS}–${MAX_OPTIONS} đáp án` };
    if (options.some((x) => !x)) return { error: "có đáp án để trống" };
    if (hasDupes(options)) return { error: "có đáp án trùng nhau" };
    const inRange = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < options.length;
    if (type === "single") {
      if (!inRange(o.answer)) return { error: "đáp án đúng không hợp lệ" };
      return { q: { ...base, type, options, answer: o.answer } };
    }
    const answers = Array.isArray(o.answers) ? Array.from(new Set(o.answers)).filter(inRange).sort((a, b) => a - b) : [];
    if (answers.length < 1) return { error: "cần ít nhất 1 đáp án đúng" };
    return { q: { ...base, type, options, answers } };
  }

  if (type === "match") {
    const pairs = Array.isArray(o.pairs)
      ? o.pairs.map((p) => ({ left: str((p as Record<string, unknown>)?.left), right: str((p as Record<string, unknown>)?.right) }))
      : [];
    if (pairs.length < 2 || pairs.length > MAX_OPTIONS) return { error: `cần 2–${MAX_OPTIONS} cặp ghép` };
    if (pairs.some((p) => !p.left || !p.right)) return { error: "có cặp ghép để trống" };
    if (hasDupes(pairs.map((p) => p.left)) || hasDupes(pairs.map((p) => p.right))) return { error: "các vế ghép không được trùng nhau" };
    return { q: { ...base, type, pairs } };
  }

  if (type === "group") {
    const groups = Array.isArray(o.groups)
      ? o.groups.map((g) => {
          const gg = g as Record<string, unknown>;
          return { name: str(gg?.name), items: Array.isArray(gg?.items) ? gg.items.map(str).filter(Boolean) : [] };
        })
      : [];
    if (groups.length < 2 || groups.length > 4) return { error: "cần 2–4 nhóm" };
    if (groups.some((g) => !g.name || g.items.length < 1)) return { error: "mỗi nhóm cần tên và ít nhất 1 mục" };
    const all = groups.flatMap((g) => g.items);
    if (all.length > 12) return { error: "tối đa 12 mục" };
    if (hasDupes(all) || hasDupes(groups.map((g) => g.name))) return { error: "tên nhóm/mục không được trùng nhau" };
    return { q: { ...base, type, groups } };
  }

  return { error: `loại câu hỏi không hỗ trợ: ${type}` };
}

export function sanitizeBank(raw: unknown): Question[] {
  if (!Array.isArray(raw)) return [];
  const out: Question[] = [];
  for (const r of raw) {
    // dữ liệu cũ: options cố định 4, answer là số
    const res = normalizeQuestion(r);
    if ("q" in res) out.push(res.q);
  }
  return out;
}

function toAttempt(q: Question, shuffleOptions: boolean): AttemptQuestion {
  const base = { sourceId: q.id };
  switch (q.type) {
    case "single": {
      if (!shuffleOptions) return { ...q, ...base };
      const order = shuffle(q.options.map((_, i) => i));
      return { ...q, ...base, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
    }
    case "multi": {
      if (!shuffleOptions) return { ...q, ...base };
      const order = shuffle(q.options.map((_, i) => i));
      return {
        ...q,
        ...base,
        options: order.map((i) => q.options[i]),
        answers: q.answers.map((a) => order.indexOf(a)).sort((a, b) => a - b),
      };
    }
    case "match": {
      const pairs = shuffleOptions ? shuffle(q.pairs) : q.pairs.slice();
      let rights = shuffle(q.pairs.map((p) => p.right));
      // tránh trường hợp xáo trộn mà vẫn trùng thứ tự đúng
      for (let t = 0; t < 5 && rights.length > 2 && rights.every((r, i) => r === pairs[i].right); t++) rights = shuffle(rights);
      return { ...q, ...base, pairs, rights };
    }
    case "group": {
      const pool = shuffle(q.groups.flatMap((g, gi) => g.items.map((text) => ({ text, group: gi }))));
      return { ...q, ...base, pool };
    }
  }
}

export function emptyAnswer(q: AttemptQuestion): Answer {
  switch (q.type) {
    case "single":
      return null;
    case "multi":
      return [];
    case "match":
      return q.pairs.map(() => null);
    case "group":
      return q.pool.map(() => null);
  }
}

export function createSession(fullBank: Question[], settings: QuizSettings): QuizSession {
  const filtered = filterByTopics(fullBank, settings.topics);
  const bank = filtered.length ? filtered : fullBank;
  const n = settings.questionCount && settings.questionCount > 0 ? Math.min(settings.questionCount, bank.length) : bank.length;
  let ordered: Question[];
  if (n < bank.length) {
    // bốc ngẫu nhiên n câu; nếu không xáo trộn thì giữ thứ tự gốc
    const picked = shuffle(bank.map((_, i) => i)).slice(0, n);
    if (!settings.shuffleQuestions) picked.sort((a, b) => a - b);
    ordered = picked.map((i) => bank[i]);
  } else {
    ordered = settings.shuffleQuestions ? shuffle(bank) : bank.slice();
  }
  const questions = ordered.map((q) => toAttempt(q, settings.shuffleOptions));
  const now = Date.now();
  return {
    settings,
    questions,
    answers: questions.map(emptyAnswer),
    flags: questions.map(() => false),
    checked: questions.map(() => false),
    timeSpent: questions.map(() => 0),
    current: 0,
    startedAt: now,
    endsAt: now + settings.durationMin * 60_000,
    finishedAt: null,
  };
}

/** Phiên cũ (trước khi có nhiều loại câu hỏi) không dùng được nữa. */
export function isSessionUsable(s: unknown): s is QuizSession {
  if (!s || typeof s !== "object") return false;
  const x = s as QuizSession;
  return (
    Array.isArray(x.questions) &&
    x.questions.length > 0 &&
    x.questions.every((q) => q && typeof q === "object" && "type" in q) &&
    Array.isArray(x.checked) &&
    Array.isArray(x.timeSpent)
  );
}

const asArr = (a: Answer): (number | null)[] => (Array.isArray(a) ? a : []);

/** Câu đã được trả lời đầy đủ? */
export function isComplete(q: AttemptQuestion, a: Answer): boolean {
  switch (q.type) {
    case "single":
      return typeof a === "number";
    case "multi":
      return asArr(a).length > 0;
    case "match":
    case "group":
      return asArr(a).length > 0 && asArr(a).every((x) => x !== null);
  }
}

/** Đã có thao tác trả lời (kể cả chưa đầy đủ)? */
export function isStarted(q: AttemptQuestion, a: Answer): boolean {
  if (q.type === "single") return typeof a === "number";
  return asArr(a).some((x) => x !== null);
}

export function isCorrect(q: AttemptQuestion, a: Answer): boolean {
  switch (q.type) {
    case "single":
      return a === q.answer;
    case "multi": {
      const sel = [...asArr(a)].sort();
      return sel.length === q.answers.length && sel.every((x, i) => x === q.answers[i]);
    }
    case "match": {
      const arr = asArr(a);
      return q.pairs.every((p, i) => arr[i] != null && q.rights[arr[i] as number] === p.right);
    }
    case "group": {
      const arr = asArr(a);
      return q.pool.every((it, i) => arr[i] === it.group);
    }
  }
}

/** Số phần đúng / tổng số phần (dùng hiển thị chi tiết ghép cặp & phân nhóm). */
export function partialScore(q: AttemptQuestion, a: Answer): { ok: number; total: number } | null {
  const arr = asArr(a);
  if (q.type === "match") return { ok: q.pairs.filter((p, i) => arr[i] != null && q.rights[arr[i] as number] === p.right).length, total: q.pairs.length };
  if (q.type === "group") return { ok: q.pool.filter((it, i) => arr[i] === it.group).length, total: q.pool.length };
  return null;
}

export function markOf(q: AttemptQuestion, a: Answer): ResultMark {
  if (!isStarted(q, a)) return "b";
  return isCorrect(q, a) ? "c" : "w";
}

export function scoreSession(s: QuizSession) {
  const marks = s.questions.map((q, i) => markOf(q, s.answers[i]));
  const correct = marks.filter((m) => m === "c").length;
  const wrong = marks.filter((m) => m === "w").length;
  const blank = marks.filter((m) => m === "b").length;
  const total = s.questions.length;
  return {
    marks,
    correct,
    wrong,
    blank,
    total,
    score10: total ? Math.round((correct / total) * 100) / 10 : 0,
    percent: total ? Math.round((correct / total) * 100) : 0,
  };
}
