import { NextResponse } from "next/server";
import { getOrCreateUser } from "@/lib/user";

export async function GET() {
  const user = await getOrCreateUser();
  return NextResponse.json({ user });
}
