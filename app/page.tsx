"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QuestionManager from "@/components/QuestionManager";
import QuizScreen from "@/components/QuizScreen";
import ResultScreen from "@/components/ResultScreen";
import StartScreen from "@/components/StartScreen";
import ThemeToggle from "@/components/ThemeToggle";
import * as store from "@/lib/storage";
import type { HistoryEntry, Question, QuizSession, QuizSettings } from "@/lib/types";
import { createSession, scoreSession, uid } from "@/lib/utils";

type View = "start" | "quiz" | "result" | "manage";

export default function Home() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("start");
  const [bank, setBank] = useState<Question[]>([]);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastName, setLastName] = useState("");

  // Tải dữ liệu từ localStorage sau khi mount (tránh lệch hydrate)
  useEffect(() => {
    setBank(store.loadQuestions());
    setHistory(store.loadHistory());
    setLastName(store.loadLastName());
    const s = store.loadSession();
    if (s && Array.isArray(s.questions) && s.questions.length) setSession(s);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) store.saveSession(session);
  }, [session, ready]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  const updateBank = (qs: Question[]) => {
    setBank(qs);
    store.saveQuestions(qs);
  };

  const start = (settings: QuizSettings, source: Question[] = bank) => {
    if (!source.length) return;
    store.saveLastName(settings.name);
    setLastName(settings.name);
    setSession(createSession(source, settings));
    setView("quiz");
  };

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const submit = useCallback(() => {
    const s = sessionRef.current;
    if (!s || s.finishedAt) return;
    const done: QuizSession = { ...s, finishedAt: Math.min(Date.now(), s.endsAt) };
    const sc = scoreSession(done);
    store.addHistory({
      id: uid("h"),
      name: s.settings.name,
      mode: s.settings.mode,
      correct: sc.correct,
      total: sc.total,
      durationSec: Math.round((Math.min(Date.now(), s.endsAt) - s.startedAt) / 1000),
      at: Date.now(),
    });
    sessionRef.current = done;
    setSession(done);
    setHistory(store.loadHistory());
    setView("result");
  }, []);

  const retryWrong = () => {
    if (!session) return;
    const wrong = session.questions.filter((q, i) => session.answers[i] !== q.answer);
    const source = wrong.map((q) => bank.find((b) => b.id === q.sourceId) ?? { ...q, id: q.sourceId });
    start(session.settings, source);
  };

  const resumable = session && !session.finishedAt ? session : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-slate-50/80 backdrop-blur dark:border-slate-800/70 dark:bg-slate-950/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <button
            className="flex items-center gap-2 font-semibold"
            onClick={() => view !== "quiz" && setView("start")}
            aria-label="Trang chủ"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">🌿</span>
            <span className="hidden sm:inline">Ôn tập Hệ sinh thái</span>
          </button>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 px-4 py-6 sm:py-8">
        {!ready ? (
          <div className="flex justify-center py-24">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          </div>
        ) : view === "quiz" && session && !session.finishedAt ? (
          <QuizScreen session={session} onChange={setSession} onSubmit={submit} onExit={() => setView("start")} />
        ) : view === "result" && session?.finishedAt ? (
          <ResultScreen
            session={session}
            onRetry={() => start(session.settings)}
            onRetryWrong={retryWrong}
            onHome={() => setView("start")}
          />
        ) : view === "manage" ? (
          <QuestionManager questions={bank} onChange={updateBank} onBack={() => setView("start")} />
        ) : (
          <StartScreen
            questionCount={bank.length}
            initialName={lastName}
            resumable={resumable}
            history={history}
            onStart={(s) => start(s)}
            onResume={() => setView("quiz")}
            onDiscardResume={() => setSession(null)}
            onManage={() => setView("manage")}
            onClearHistory={() => {
              store.clearHistory();
              setHistory([]);
            }}
          />
        )}
      </main>

      <footer className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
        Dữ liệu câu hỏi và kết quả được lưu trên trình duyệt của bạn (localStorage).
      </footer>
    </div>
  );
}
