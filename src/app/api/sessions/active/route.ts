import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/user";

export async function GET() {
  const userId = getUserId();

  const session = await prisma.session.findFirst({
    where: { userId, status: { in: ["ACTIVE", "PAUSED"] } },
    orderBy: { startAt: "desc" },
  });

  return NextResponse.json({ session });
}
