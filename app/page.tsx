"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Leaderboard from "@/components/Leaderboard";
import QuestionManager from "@/components/QuestionManager";
import QuizScreen from "@/components/QuizScreen";
import ResultScreen from "@/components/ResultScreen";
import StartScreen from "@/components/StartScreen";
import ThemeToggle from "@/components/ThemeToggle";
import { createSession, scoreSession } from "@/lib/quiz";
import * as store from "@/lib/storage";
import type { AttemptQuestion, HistoryEntry, Question, QuizSession, QuizSettings } from "@/lib/types";
import { uid } from "@/lib/utils";

type View = "start" | "quiz" | "result" | "manage" | "leaderboard";

/** Đưa câu hỏi trong lượt làm về dạng gốc (dùng khi "ôn lại câu sai" mà ngân hàng đã đổi). */
function toQuestion(q: AttemptQuestion): Question {
  switch (q.type) {
    case "single":
      return { id: q.sourceId, type: "single", question: q.question, explanation: q.explanation, topics: q.topics, options: q.options, answer: q.answer };
    case "multi":
      return { id: q.sourceId, type: "multi", question: q.question, explanation: q.explanation, topics: q.topics, options: q.options, answers: q.answers };
    case "match":
      return { id: q.sourceId, type: "match", question: q.question, explanation: q.explanation, topics: q.topics, pairs: q.pairs };
    case "group":
      return { id: q.sourceId, type: "group", question: q.question, explanation: q.explanation, topics: q.topics, groups: q.groups };
  }
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("start");
  const [bank, setBank] = useState<Question[]>([]);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastName, setLastName] = useState("");
  const [lastEntryId, setLastEntryId] = useState<string | null>(null);
  const [leaderboardBack, setLeaderboardBack] = useState<View>("start");

  useEffect(() => {
    setBank(store.loadQuestions());
    setHistory(store.loadHistory());
    setLastName(store.loadLastName());
    setSession(store.loadSession());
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

  const submit = useCallback((final: QuizSession) => {
    if (final.finishedAt) return;
    const finishedAt = Math.min(Date.now(), final.endsAt);
    const done: QuizSession = { ...final, finishedAt };
    const sc = scoreSession(done);
    const entry: HistoryEntry = {
      id: uid("h"),
      name: final.settings.name,
      mode: final.settings.mode,
      correct: sc.correct,
      wrong: sc.wrong,
      blank: sc.blank,
      total: sc.total,
      durationMs: finishedAt - final.startedAt,
      results: sc.marks,
      topics: final.settings.topics,
      at: Date.now(),
    };
    store.addHistory(entry);
    setLastEntryId(entry.id);
    sessionRef.current = done;
    setSession(done);
    setHistory(store.loadHistory());
    setView("result");
  }, []);

  const retryWrong = () => {
    if (!session) return;
    const sc = scoreSession(session);
    const wrong = session.questions.filter((_, i) => sc.marks[i] !== "c");
    const source = wrong.map((q) => bank.find((b) => b.id === q.sourceId) ?? toQuestion(q));
    start(session.settings, source);
  };

  const openLeaderboard = (from: View) => {
    setLeaderboardBack(from);
    setView("leaderboard");
  };

  const resumable = session && !session.finishedAt ? session : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-navy-700/80 text-white backdrop-blur-md dark:bg-navy-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <button className="flex items-center gap-3 font-bold" onClick={() => view !== "quiz" && setView("start")} aria-label="Trang chủ">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-xl shadow-md">🌿</span>
            <span className="hidden text-lg sm:inline">Ôn tập Hệ sinh thái</span>
          </button>
          <div className="flex items-center gap-1">
            {view !== "quiz" && view !== "leaderboard" && (
              <button className="btn-on-blue !px-3 !py-2 text-sm" onClick={() => openLeaderboard(view)}>
                🏆 <span className="hidden sm:inline">Bảng xếp hạng</span>
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 sm:py-8">
        {!ready ? (
          <div className="flex justify-center py-24">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
          </div>
        ) : view === "quiz" && session && !session.finishedAt ? (
          <QuizScreen
            session={session}
            onChange={setSession}
            onSubmit={submit}
            onExit={(s) => {
              setSession(s);
              setView("start");
            }}
          />
        ) : view === "result" && session?.finishedAt ? (
          <ResultScreen
            session={session}
            onRetry={() => start(session.settings)}
            onRetryWrong={retryWrong}
            onHome={() => setView("start")}
            onLeaderboard={() => openLeaderboard("result")}
          />
        ) : view === "manage" ? (
          <QuestionManager questions={bank} onChange={updateBank} onBack={() => setView("start")} />
        ) : view === "leaderboard" ? (
          <Leaderboard
            history={history}
            highlightId={lastEntryId}
            onBack={() => setView(leaderboardBack === "result" && session?.finishedAt ? "result" : "start")}
            onClear={() => {
              store.clearHistory();
              setHistory([]);
            }}
          />
        ) : (
          <StartScreen
            questions={bank}
            initialName={lastName}
            resumable={resumable}
            history={history}
            onStart={(s) => start(s)}
            onResume={() => setView("quiz")}
            onDiscardResume={() => setSession(null)}
            onManage={() => setView("manage")}
            onLeaderboard={() => openLeaderboard("start")}
          />
        )}
      </main>

      <footer className="py-6 text-center text-xs text-white/60">Dữ liệu câu hỏi và kết quả được lưu trên trình duyệt của bạn (localStorage).</footer>
    </div>
  );
}
