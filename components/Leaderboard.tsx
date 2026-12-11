"use client";

import { useMemo, useState } from "react";
import { Dot } from "./ResultScreen";
import type { HistoryEntry, QuizMode } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  history: HistoryEntry[];
  highlightId?: string | null;
  onBack: () => void;
  onClear: () => void;
}

type ModeFilter = "all" | QuizMode;

function fmtMs(ms: number) {
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export default function Leaderboard({ history, highlightId, onBack, onClear }: Props) {
  const [mode, setMode] = useState<ModeFilter>("all");
  const [confirm, setConfirm] = useState(false);

  const rows = useMemo(
    () =>
      history
        .filter((h) => mode === "all" || h.mode === mode)
        .slice()
        .sort((a, b) => {
          const pa = a.total ? a.correct / a.total : 0;
          const pb = b.total ? b.correct / b.total : 0;
          return pb - pa || b.correct - a.correct || a.durationMs - b.durationMs || a.at - b.at;
        }),
    [history, mode],
  );
  const showDots = rows.every((r) => r.total <= 30);

  return (
    <div className="mx-auto w-full max-w-5xl animate-fade-in">
      <div className="mb-5 flex flex-wrap items-center gap-3 text-white">
        <button className="btn-on-blue h-11 w-11 !p-0" onClick={onBack} aria-label="Quay lại">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold sm:text-3xl">🏆 Bảng xếp hạng</h1>
          <p className="text-white/75">Xếp theo tỷ lệ đúng, sau đó theo thời gian làm bài (nhanh hơn xếp trên)</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-white/10 p-1 ring-1 ring-white/20">
          {(
            [
              ["all", "Tất cả"],
              ["exam", "Thi thử"],
              ["practice", "Ôn luyện"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={cn("rounded-lg px-3 py-2 text-sm font-semibold", mode === id ? "bg-white text-navy-900" : "text-white/80 hover:bg-white/10")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-10 text-center text-slate-500 dark:text-slate-400">Chưa có lượt làm bài nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead className="whitespace-nowrap border-b-2 border-slate-200 text-sm font-bold text-slate-800 dark:border-slate-700 dark:text-slate-200">
                <tr>
                  <th className="px-5 py-4 text-center">Hạng</th>
                  <th className="px-3 py-4">Họ tên</th>
                  <th className="px-3 py-4 text-center">{showDots ? "Kết quả từng câu" : "Đúng / Tổng"}</th>
                  <th className="px-3 py-4 text-center">Đúng</th>
                  <th className="px-3 py-4 text-center">Sai</th>
                  <th className="px-3 py-4 text-center">Điểm</th>
                  <th className="bg-slate-50 px-5 py-4 text-center dark:bg-slate-800/60">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((r, i) => {
                  const score = r.total ? Math.round((r.correct / r.total) * 100) / 10 : 0;
                  const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : null;
                  return (
                    <tr key={r.id} className={cn("transition", r.id === highlightId ? "bg-amber-50 dark:bg-amber-500/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/40")}>
                      <td className="px-5 py-3.5 text-center text-lg font-bold">{medal ?? i + 1}</td>
                      <td className="px-3 py-3.5">
                        <p className="font-bold">{r.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {r.mode === "exam" ? "Thi thử" : "Ôn luyện"} · {r.topics?.length ? r.topics.join("+") : "Tất cả"} · {new Date(r.at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        {showDots ? (
                          <div className="flex justify-center gap-1">
                            {r.results.map((m, k) => (
                              <Dot key={k} mark={m} />
                            ))}
                          </div>
                        ) : (
                          <div className="mx-auto w-32">
                            <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                              <div className="h-full bg-emerald-500" style={{ width: `${r.total ? (r.correct / r.total) * 100 : 0}%` }} />
                            </div>
                            <p className="mt-1 text-center text-xs text-slate-500">
                              {r.correct}/{r.total}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-center text-lg font-bold text-emerald-600 dark:text-emerald-400">{r.correct}</td>
                      <td className="px-3 py-3.5 text-center text-lg font-bold text-brand-600 dark:text-brand-400">{r.wrong + r.blank}</td>
                      <td className="px-3 py-3.5 text-center text-lg font-extrabold">{score.toFixed(1)}</td>
                      <td className="bg-slate-50 px-5 py-3.5 text-center font-mono tabular-nums dark:bg-slate-800/60">{fmtMs(r.durationMs)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="mt-4 flex justify-end">
          {confirm ? (
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-white ring-1 ring-white/20">
              Xóa toàn bộ lịch sử?
              <button className="btn-danger !px-3 !py-1.5 text-sm" onClick={() => { onClear(); setConfirm(false); }}>
                Xóa
              </button>
              <button className="btn-on-blue !px-3 !py-1.5 text-sm" onClick={() => setConfirm(false)}>
                Hủy
              </button>
            </div>
          ) : (
            <button className="btn-on-blue text-sm" onClick={() => setConfirm(true)}>
              🗑 Xóa lịch sử
            </button>
          )}
        </div>
      )}
      <p className="mt-4 text-center text-sm text-white/60">Kết quả được lưu trên trình duyệt này (tối đa 100 lượt gần nhất).</p>
    </div>
  );
}
