// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
import { randomBytes } from "node:crypto";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { RESET_TOKEN_TTL_MS } from "@/server/auth/reset-ttl";
import type { IdentityClient } from "./identity-client";

// Makes a reset token the existing reset-password flow accepts. Only its hash is stored; the clear token goes in the mail.
export async function issueSetPasswordToken(client: IdentityClient, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await client.passwordResetToken.create({
    data: { userId, tokenHash: hashResetToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
  });
  return token;
}
