export const LETTERS = ["A", "B", "C", "D"] as const;
export type Letter = (typeof LETTERS)[number];

export type Options = [string, string, string, string];

/** Câu hỏi gốc trong ngân hàng câu hỏi. `answer` là chỉ số 0–3 của đáp án đúng. */
export interface Question {
  id: string;
  question: string;
  options: Options;
  answer: number;
  explanation: string;
}

export type QuizMode = "practice" | "exam";

/** Câu hỏi trong một lượt làm bài (đã xáo trộn đáp án). */
export interface AttemptQuestion extends Question {
  sourceId: string;
}

export interface QuizSettings {
  name: string;
  mode: QuizMode;
  durationMin: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

export interface QuizSession {
  settings: QuizSettings;
  questions: AttemptQuestion[];
  /** Đáp án người dùng chọn theo chỉ số câu, null = chưa làm. */
  answers: (number | null)[];
  flags: boolean[];
  current: number;
  startedAt: number;
  endsAt: number;
  finishedAt: number | null;
}

export interface HistoryEntry {
  id: string;
  name: string;
  mode: QuizMode;
  correct: number;
  total: number;
  durationSec: number;
  at: number;
}
