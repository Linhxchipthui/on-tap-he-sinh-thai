import type { Question } from "./types";
import BANK from "@/data/cau-hoi.json";

export const DEFAULT_TOPIC = "Kiến thức về hệ sinh thái";
export const DEFAULT_DURATION_MIN = 30;
/** Số câu mặc định cho mỗi lượt làm bài (bốc ngẫu nhiên từ ngân hàng). */
export const DEFAULT_QUESTION_COUNT = 30;

/**
 * Bộ câu hỏi mặc định (data/cau-hoi.json): 396 câu tổng hợp từ file Excel ôn tập
 * và tài liệu PDF — 301 câu một đáp án, 51 nhiều đáp án, 36 ghép cặp, 8 phân nhóm.
 */
export const SAMPLE_QUESTIONS = BANK as Question[];
