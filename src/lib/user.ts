import { prisma } from "./db";

const DEMO_USER_ID = "demo-user";

export async function getOrCreateUser() {
  let user = await prisma.user.findUnique({ where: { id: DEMO_USER_ID } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        id: DEMO_USER_ID,
        name: "Player",
      },
    });
  }

  return user;
}

export function getUserId() {
  return DEMO_USER_ID;
}
