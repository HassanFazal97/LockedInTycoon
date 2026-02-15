"use client";

import { useEffect, useRef } from "react";
import { useTimerStore, Difficulty, SessionType } from "@/stores/timer-store";

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const DIFFICULTY_LABELS: Record<Difficulty, { label: string; desc: string }> = {
  EASY: { label: "Easy", desc: "0.9x rewards" },
  NORMAL: { label: "Normal", desc: "1.0x rewards" },
  HARD: { label: "Hard", desc: "1.15x rewards" },
};

const SESSION_PRESETS = [
  { minutes: 15, label: "15 min" },
  { minutes: 25, label: "25 min" },
  { minutes: 45, label: "45 min" },
  { minutes: 60, label: "60 min" },
  { minutes: 90, label: "90 min" },
  { minutes: 120, label: "120 min" },
];

export default function Timer() {
  const {
    status,
    elapsed,
    plannedMinutes,
    difficulty,
    sessionType,
    lastRewards,
    setConfig,
    startSession,
    tick,
    pauseSession,
    resumeSession,
    completeSession,
    failSession,
    reset,
  } = useTimerStore();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status === "RUNNING") {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status, tick]);

  const totalSeconds = plannedMinutes * 60;
  const remaining = Math.max(0, totalSeconds - elapsed);
  const progress = Math.min(100, (elapsed / totalSeconds) * 100);
  const isOvertime = elapsed >= totalSeconds;

  // Auto-prompt completion when timer hits zero
  useEffect(() => {
    if (isOvertime && status === "RUNNING") {
      completeSession();
    }
  }, [isOvertime, status, completeSession]);

  // IDLE — show config
  if (status === "IDLE") {
    return (
      <div className="flex flex-col items-center gap-8 w-full max-w-md mx-auto">
        <h2 className="text-2xl font-bold text-white">Start a Focus Session</h2>

        {/* Session type */}
        <div className="w-full">
          <label className="text-sm text-zinc-400 mb-2 block">Session Type</label>
          <div className="flex gap-2">
            {(["DW", "QT"] as SessionType[]).map((t) => (
              <button
                key={t}
                onClick={() => setConfig({ sessionType: t })}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                  sessionType === t
                    ? "bg-indigo-600 text-white"
                    : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                }`}
              >
                {t === "DW" ? "Deep Work" : "Quick Task"}
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div className="w-full">
          <label className="text-sm text-zinc-400 mb-2 block">Duration</label>
          <div className="grid grid-cols-3 gap-2">
            {SESSION_PRESETS.map((p) => (
              <button
                key={p.minutes}
                onClick={() => setConfig({ plannedMinutes: p.minutes })}
                className={`py-2 px-3 rounded-lg font-medium transition-colors ${
                  plannedMinutes === p.minutes
                    ? "bg-indigo-600 text-white"
                    : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty */}
        <div className="w-full">
          <label className="text-sm text-zinc-400 mb-2 block">Difficulty</label>
          <div className="flex gap-2">
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => setConfig({ difficulty: d })}
                className={`flex-1 py-2 px-3 rounded-lg font-medium transition-colors ${
                  difficulty === d
                    ? "bg-indigo-600 text-white"
                    : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                }`}
              >
                <div className="text-sm">{DIFFICULTY_LABELS[d].label}</div>
                <div className="text-xs opacity-60">{DIFFICULTY_LABELS[d].desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Start button */}
        <button
          onClick={startSession}
          className="w-full py-4 bg-green-600 hover:bg-green-500 text-white text-xl font-bold rounded-xl transition-colors"
        >
          Lock In
        </button>
      </div>
    );
  }

  // COMPLETED or FAILED — show rewards
  if (status === "COMPLETED" || status === "FAILED") {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto">
        <div className="text-5xl">{status === "COMPLETED" ? "🏆" : "😤"}</div>
        <h2 className="text-2xl font-bold text-white">
          {status === "COMPLETED" ? "Session Complete!" : "Session Ended Early"}
        </h2>

        {lastRewards && (
          <div className="grid grid-cols-3 gap-4 w-full">
            <div className="bg-zinc-800 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-indigo-400">+{lastRewards.fp}</div>
              <div className="text-sm text-zinc-400">Focus Points</div>
            </div>
            <div className="bg-zinc-800 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-yellow-400">+{lastRewards.coins}</div>
              <div className="text-sm text-zinc-400">Coins</div>
            </div>
            <div className="bg-zinc-800 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-emerald-400">+{lastRewards.xp}</div>
              <div className="text-sm text-zinc-400">XP</div>
            </div>
          </div>
        )}

        <button
          onClick={reset}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-colors"
        >
          Start New Session
        </button>
      </div>
    );
  }

  // RUNNING or PAUSED — show timer
  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-md mx-auto">
      <div className="text-sm text-zinc-400 uppercase tracking-widest">
        {status === "PAUSED" ? "Paused" : "Locked In"}
      </div>

      {/* Circular progress ring */}
      <div className="relative w-64 h-64">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#27272a"
            strokeWidth="6"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={status === "PAUSED" ? "#eab308" : "#6366f1"}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 45}`}
            strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-5xl font-mono font-bold text-white">
            {formatTime(remaining)}
          </div>
          <div className="text-sm text-zinc-500 mt-1">
            {formatTime(elapsed)} elapsed
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-3 w-full">
        {status === "RUNNING" ? (
          <button
            onClick={pauseSession}
            className="flex-1 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl transition-colors"
          >
            Pause
          </button>
        ) : (
          <button
            onClick={resumeSession}
            className="flex-1 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-colors"
          >
            Resume
          </button>
        )}
        <button
          onClick={failSession}
          className="flex-1 py-3 bg-red-600/20 hover:bg-red-600/40 text-red-400 font-bold rounded-xl transition-colors border border-red-600/30"
        >
          Give Up
        </button>
      </div>

      <div className="text-xs text-zinc-600">
        {difficulty} mode &middot; {plannedMinutes} min {sessionType === "DW" ? "Deep Work" : "Quick Task"}
      </div>
    </div>
  );
}
