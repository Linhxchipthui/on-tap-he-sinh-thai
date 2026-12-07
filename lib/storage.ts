import { SAMPLE_QUESTIONS } from "./questions";
import type { HistoryEntry, Question, QuizSession } from "./types";
import { isValidQuestion } from "./utils";

const KEYS = {
  questions: "hst-quiz:questions",
  session: "hst-quiz:session",
  history: "hst-quiz:history",
  lastName: "hst-quiz:last-name",
} as const;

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
    const valid = stored.filter(isValidQuestion);
    if (valid.length > 0 || stored.length === 0) return valid;
  }
  return SAMPLE_QUESTIONS;
}
export const saveQuestions = (qs: Question[]) => write(KEYS.questions, qs);

export const loadSession = () => read<QuizSession>(KEYS.session);
export const saveSession = (s: QuizSession | null) => write(KEYS.session, s);

export const loadHistory = () => read<HistoryEntry[]>(KEYS.history) ?? [];
export function addHistory(entry: HistoryEntry) {
  write(KEYS.history, [entry, ...loadHistory()].slice(0, 10));
}
export const clearHistory = () => write(KEYS.history, null);

export const loadLastName = () => read<string>(KEYS.lastName) ?? "";
export const saveLastName = (n: string) => write(KEYS.lastName, n);
