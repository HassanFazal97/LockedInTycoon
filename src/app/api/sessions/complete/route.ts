import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/user";
import { calculateRewards, Difficulty } from "@/lib/rewards";

export async function POST(req: Request) {
  const userId = getUserId();
  const body = await req.json();
  const { sessionId } = body;

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required" }, { status: 400 });
  }

  const session = await prisma.session.findUnique({ where: { id: sessionId } });

  if (!session || session.userId !== userId) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (session.status !== "ACTIVE" && session.status !== "PAUSED") {
    return NextResponse.json({ error: "Session already ended" }, { status: 400 });
  }

  const now = new Date();
  const elapsedMs = now.getTime() - session.startAt.getTime();
  const elapsedMinutes = Math.max(1, Math.floor((elapsedMs / 1000 - session.pausedSeconds) / 60));
  const actualMinutes = Math.min(elapsedMinutes, session.plannedMinutes);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const rewards = calculateRewards(
    actualMinutes,
    user.streakCount,
    session.difficulty as Difficulty,
    true
  );

  // Update streak
  const lastActive = user.lastActiveAt;
  const hoursSinceActive = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60);
  let newStreak = user.streakCount;
  if (hoursSinceActive > 48) {
    newStreak = 1; // Reset streak
  } else if (hoursSinceActive > 20) {
    newStreak = user.streakCount + 1; // New day, increment
  }
  // Otherwise same day, keep streak

  // Transaction: update session, user balances, and create ledger entry
  const [updatedSession] = await prisma.$transaction([
    prisma.session.update({
      where: { id: sessionId },
      data: {
        status: "COMPLETED",
        endAt: now,
        fpAwarded: rewards.fp,
        coinsAwarded: rewards.coins,
        xpAwarded: rewards.xp,
      },
    }),
    prisma.user.update({
      where: { id: userId },
      data: {
        fpBalance: { increment: rewards.fp },
        coinBalance: { increment: rewards.coins },
        xpBalance: { increment: rewards.xp },
        streakCount: newStreak,
        lastActiveAt: now,
      },
    }),
    prisma.ledgerTransaction.create({
      data: {
        userId,
        type: "EARN_SESSION",
        amountFP: rewards.fp,
        amountCoins: rewards.coins,
        amountXP: rewards.xp,
        refType: "session",
        refId: sessionId,
      },
    }),
  ]);

  return NextResponse.json({
    session: updatedSession,
    rewards,
    streak: newStreak,
  });
}
