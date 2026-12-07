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

/** mm:ss từ số giây */
export function formatTime(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/** Thời lượng ngắn gọn từ mili giây: "8,4 giây" / "1 phút 05 giây" */
export function formatDuration(ms: number) {
  const sec = Math.max(0, ms) / 1000;
  if (sec < 60) return `${sec.toFixed(1).replace(".", ",")} giây`;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m} phút ${String(s).padStart(2, "0")} giây`;
}
