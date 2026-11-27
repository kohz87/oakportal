import type { PrismaClient } from "../../../src/generated/prisma/client";

// The email must already be normalised (lower case), the way sign-in looks it up.
export async function findUserByEmail(db: PrismaClient, email: string): Promise<{ id: string; mustChangePassword: boolean } | null> {
  return db.user.findUnique({ where: { email }, select: { id: true, mustChangePassword: true } });
}
