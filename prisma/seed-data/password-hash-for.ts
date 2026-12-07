import { compare, hash } from "bcryptjs";
import type { PrismaClient } from "../../src/generated/prisma/client";

// bcrypt cost 12, the same as the app's password hashing (and the same cheap cost 4 under Vitest).
const BCRYPT_COST = process.env.NODE_ENV === "test" && Boolean(process.env.VITEST) ? 4 : 12;

// Returns the existing hash when it already matches the password, otherwise a new hash.
export async function passwordHashFor(db: PrismaClient, email: string, password: string): Promise<string> {
  const existing = await db.user.findUnique({ where: { email }, select: { passwordHash: true } });
  if (existing?.passwordHash && (await compare(password, existing.passwordHash))) {
    return existing.passwordHash;
  }
  return hash(password, BCRYPT_COST);
}
