export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 8;

export type QuestionType = "single" | "multi" | "match" | "group";

export const TYPE_LABELS: Record<QuestionType, string> = {
  single: "Một đáp án",
  multi: "Nhiều đáp án",
  match: "Ghép cặp",
  group: "Phân nhóm",
};

/** Chủ đề theo công ty trong Hệ sinh thái. */
export type Topic = "TCB" | "OM" | "MAG" | "HST";
export const TOPICS: Topic[] = ["TCB", "OM", "MAG", "HST"];
export const TOPIC_LABELS: Record<Topic, string> = {
  TCB: "Techcombank",
  OM: "One Mount",
  MAG: "Masterise",
  HST: "Chung (Hệ sinh thái)",
};

interface BaseQuestion {
  id: string;
  question: string;
  explanation: string;
  /** Chủ đề gán thủ công; bỏ trống thì tự nhận diện theo từ khóa. */
  topics?: Topic[];
}

/** Trắc nghiệm một đáp án đúng. `answer` là chỉ số đáp án đúng. */
export interface SingleQuestion extends BaseQuestion {
  type: "single";
  options: string[];
  answer: number;
}

/** Trắc nghiệm nhiều đáp án đúng. */
export interface MultiQuestion extends BaseQuestion {
  type: "multi";
  options: string[];
  answers: number[];
}

export interface MatchPair {
  left: string;
  right: string;
}

/** Ghép cặp 1–1: mỗi vế trái ghép với đúng một vế phải. */
export interface MatchQuestion extends BaseQuestion {
  type: "match";
  pairs: MatchPair[];
}

export interface Group {
  name: string;
  items: string[];
}

/** Phân nhóm: xếp các mục vào đúng nhóm. */
export interface GroupQuestion extends BaseQuestion {
  type: "group";
  groups: Group[];
}

export type Question = SingleQuestion | MultiQuestion | MatchQuestion | GroupQuestion;

/* ---------- Câu hỏi trong một lượt làm bài (đã xáo trộn) ---------- */

export type AttemptSingle = SingleQuestion & { sourceId: string };
export type AttemptMulti = MultiQuestion & { sourceId: string };
/** `rights`: danh sách vế phải đã xáo trộn để hiển thị. */
export type AttemptMatch = MatchQuestion & { sourceId: string; rights: string[] };
/** `pool`: các mục đã xáo trộn, kèm chỉ số nhóm đúng. */
export type AttemptGroup = GroupQuestion & { sourceId: string; pool: { text: string; group: number }[] };
export type AttemptQuestion = AttemptSingle | AttemptMulti | AttemptMatch | AttemptGroup;

/**
 * Câu trả lời:
 * - single: number | null
 * - multi: number[]
 * - match: (number | null)[] — với mỗi vế trái, chỉ số trong `rights`
 * - group: (number | null)[] — với mỗi mục trong `pool`, chỉ số nhóm
 */
export type Answer = number | null | number[] | (number | null)[];

export type QuizMode = "practice" | "exam";

export interface QuizSettings {
  name: string;
  mode: QuizMode;
  durationMin: number;
  /** Số câu mỗi lượt; bỏ trống = làm tất cả. */
  questionCount?: number;
  /** Chỉ lấy câu hỏi thuộc các chủ đề này; bỏ trống = tất cả (ngẫu nhiên). */
  topics?: Topic[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

export interface QuizSession {
  settings: QuizSettings;
  questions: AttemptQuestion[];
  answers: Answer[];
  flags: boolean[];
  /** Ôn luyện: câu đã bấm kiểm tra (đã hiện đáp án). */
  checked: boolean[];
  /** Thời gian (ms) dành cho từng câu. */
  timeSpent: number[];
  current: number;
  startedAt: number;
  endsAt: number;
  finishedAt: number | null;
}

export type ResultMark = "c" | "w" | "b";

export interface HistoryEntry {
  id: string;
  name: string;
  mode: QuizMode;
  correct: number;
  wrong: number;
  blank: number;
  total: number;
  durationMs: number;
  results: ResultMark[];
  at: number;
  /** Chủ đề đã chọn khi làm bài (bỏ trống = tất cả). */
  topics?: Topic[];
}
