import { create } from "zustand";

export type SessionType = "DW" | "QT";
export type Difficulty = "EASY" | "NORMAL" | "HARD";

interface TimerState {
  // Session config
  sessionType: SessionType;
  difficulty: Difficulty;
  plannedMinutes: number;

  // Active session
  sessionId: string | null;
  status: "IDLE" | "RUNNING" | "PAUSED" | "COMPLETED" | "FAILED";
  startedAt: number | null; // timestamp
  elapsed: number; // seconds elapsed (not counting pauses)
  pausedAt: number | null;
  totalPausedMs: number;

  // Last session rewards
  lastRewards: { fp: number; coins: number; xp: number } | null;

  // Actions
  setConfig: (config: { sessionType?: SessionType; difficulty?: Difficulty; plannedMinutes?: number }) => void;
  startSession: () => Promise<void>;
  tick: () => void;
  pauseSession: () => void;
  resumeSession: () => void;
  completeSession: () => Promise<void>;
  failSession: () => Promise<void>;
  reset: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  sessionType: "DW",
  difficulty: "NORMAL",
  plannedMinutes: 25,

  sessionId: null,
  status: "IDLE",
  startedAt: null,
  elapsed: 0,
  pausedAt: null,
  totalPausedMs: 0,

  lastRewards: null,

  setConfig: (config) => set(config),

  startSession: async () => {
    const { plannedMinutes, sessionType, difficulty } = get();

    const res = await fetch("/api/sessions/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plannedMinutes, type: sessionType, difficulty }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to start session");
    }

    const data = await res.json();

    set({
      sessionId: data.session.id,
      status: "RUNNING",
      startedAt: Date.now(),
      elapsed: 0,
      pausedAt: null,
      totalPausedMs: 0,
      lastRewards: null,
    });
  },

  tick: () => {
    const { status, startedAt, totalPausedMs } = get();
    if (status !== "RUNNING" || !startedAt) return;

    const now = Date.now();
    const elapsed = Math.floor((now - startedAt - totalPausedMs) / 1000);
    set({ elapsed });
  },

  pauseSession: () => {
    if (get().status !== "RUNNING") return;
    set({ status: "PAUSED", pausedAt: Date.now() });
  },

  resumeSession: () => {
    const { status, pausedAt, totalPausedMs } = get();
    if (status !== "PAUSED" || !pausedAt) return;

    const pauseDuration = Date.now() - pausedAt;
    set({
      status: "RUNNING",
      pausedAt: null,
      totalPausedMs: totalPausedMs + pauseDuration,
    });
  },

  completeSession: async () => {
    const { sessionId } = get();
    if (!sessionId) return;

    const res = await fetch("/api/sessions/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });

    if (!res.ok) {
      throw new Error("Failed to complete session");
    }

    const data = await res.json();
    set({
      status: "COMPLETED",
      lastRewards: data.rewards,
    });
  },

  failSession: async () => {
    const { sessionId } = get();
    if (!sessionId) return;

    const res = await fetch("/api/sessions/fail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });

    if (!res.ok) {
      throw new Error("Failed to end session");
    }

    const data = await res.json();
    set({
      status: "FAILED",
      lastRewards: data.rewards,
    });
  },

  reset: () =>
    set({
      sessionId: null,
      status: "IDLE",
      startedAt: null,
      elapsed: 0,
      pausedAt: null,
      totalPausedMs: 0,
      lastRewards: null,
    }),
}));
