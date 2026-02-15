import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrCreateUser } from "@/lib/user";

export async function POST(req: Request) {
  const user = await getOrCreateUser();
  const body = await req.json();

  const { plannedMinutes, type = "DW", difficulty = "NORMAL" } = body;

  if (!plannedMinutes || plannedMinutes < 1 || plannedMinutes > 180) {
    return NextResponse.json(
      { error: "plannedMinutes must be between 1 and 180" },
      { status: 400 }
    );
  }

  // Check for existing active session
  const existing = await prisma.session.findFirst({
    where: { userId: user.id, status: { in: ["ACTIVE", "PAUSED"] } },
  });

  if (existing) {
    return NextResponse.json(
      { error: "You already have an active session", sessionId: existing.id },
      { status: 409 }
    );
  }

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      type,
      difficulty,
      plannedMinutes,
    },
  });

  return NextResponse.json({ session });
}
