import { SAMPLE_QUESTIONS } from "./questions";
import { isSessionUsable, sanitizeBank } from "./quiz";
import type { HistoryEntry, Question, QuizSession } from "./types";

const KEYS = {
  questions: "hst-quiz:questions",
  session: "hst-quiz:session",
  history: "hst-quiz:history",
  lastName: "hst-quiz:last-name",
} as const;

const HISTORY_LIMIT = 100;

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* bộ nhớ đầy hoặc bị chặn — bỏ qua */
  }
}

export function loadQuestions(): Question[] {
  const stored = read<unknown>(KEYS.questions);
  if (Array.isArray(stored)) {
    if (stored.length === 0) return [];
    // Bộ mẫu cũ (id "hst-…", chưa chỉnh sửa gì thêm) → tự nâng cấp lên bộ câu hỏi mới
    const isOldSamples = stored.every((x) => !!x && typeof x === "object" && String((x as { id?: unknown }).id ?? "").startsWith("hst-"));
    if (isOldSamples) return SAMPLE_QUESTIONS;
    const valid = sanitizeBank(stored);
    if (valid.length > 0) return valid;
  }
  return SAMPLE_QUESTIONS;
}
export const saveQuestions = (qs: Question[]) => write(KEYS.questions, qs);

export function loadSession(): QuizSession | null {
  const s = read<unknown>(KEYS.session);
  return isSessionUsable(s) ? s : null;
}
export const saveSession = (s: QuizSession | null) => write(KEYS.session, s);

export function loadHistory(): HistoryEntry[] {
  const h = read<unknown>(KEYS.history);
  if (!Array.isArray(h)) return [];
  // bỏ các bản ghi định dạng cũ
  return h.filter((x): x is HistoryEntry => !!x && typeof x === "object" && typeof (x as HistoryEntry).durationMs === "number" && Array.isArray((x as HistoryEntry).results));
}
export function addHistory(entry: HistoryEntry) {
  write(KEYS.history, [entry, ...loadHistory()].slice(0, HISTORY_LIMIT));
}
export const clearHistory = () => write(KEYS.history, null);

export const loadLastName = () => read<string>(KEYS.lastName) ?? "";
export const saveLastName = (n: string) => write(KEYS.lastName, n);
