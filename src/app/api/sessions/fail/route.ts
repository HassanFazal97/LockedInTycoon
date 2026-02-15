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

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Still give partial rewards for time spent, but with fail penalty
  const rewards = calculateRewards(
    elapsedMinutes,
    user.streakCount,
    session.difficulty as Difficulty,
    false
  );

  const [updatedSession] = await prisma.$transaction([
    prisma.session.update({
      where: { id: sessionId },
      data: {
        status: "FAILED",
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
  });
}
