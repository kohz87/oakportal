import type { Prisma } from "@/generated/prisma/client";
import { signInKey } from "./sign-in-key";

// Forgets one account's sign-in attempts (after a successful sign-in or a password reset). Global counts are left alone.
export async function clearSignInAttempts(tx: Pick<Prisma.TransactionClient, "authAttempt">, email: string): Promise<void> {
  await tx.authAttempt.deleteMany({ where: { key: signInKey(email) } });
}
