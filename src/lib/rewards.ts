export type Difficulty = "EASY" | "NORMAL" | "HARD";

const DIFFICULTY_MULTIPLIERS: Record<Difficulty, number> = {
  EASY: 0.9,
  NORMAL: 1.0,
  HARD: 1.15,
};

const COMPLETION_BONUS = 10;
const FAIL_PENALTY = -5;
const COIN_RATE = 0.35;
const XP_EXPONENT = 1.08;
const XP_MULTIPLIER = 0.6;
const MAX_STREAK_BONUS = 0.5;
const STREAK_RATE = 0.05;

export function calculateStreakMultiplier(streakDays: number): number {
  return 1 + Math.min(MAX_STREAK_BONUS, STREAK_RATE * streakDays);
}

export function calculateRewards(
  minutes: number,
  streakDays: number,
  difficulty: Difficulty,
  completed: boolean
) {
  const mStreak = calculateStreakMultiplier(streakDays);
  const mDiff = DIFFICULTY_MULTIPLIERS[difficulty];

  const fpBase = minutes;
  const bonus = completed ? COMPLETION_BONUS : FAIL_PENALTY;
  const fp = Math.round(fpBase * mStreak * mDiff + bonus);

  const coins = Math.round(Math.max(0, fp) * COIN_RATE);
  const xp = Math.round(Math.pow(minutes, XP_EXPONENT) * XP_MULTIPLIER * mDiff);

  return {
    fp: Math.max(0, fp),
    coins,
    xp,
  };
}
