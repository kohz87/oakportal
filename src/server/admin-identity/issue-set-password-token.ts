// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { randomBytes } from "node:crypto";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import type { IdentityClient } from "./identity-client";
import { INVITE_TOKEN_TTL_MS } from "./invite-ttl";

// Makes an invitation token (valid 7 days) the existing reset-password flow accepts. Only its hash is stored; the clear token goes in the mail.
export async function issueSetPasswordToken(client: IdentityClient, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await client.passwordResetToken.create({
    data: { userId, tokenHash: hashResetToken(token), expiresAt: new Date(Date.now() + INVITE_TOKEN_TTL_MS) },
  });
  return token;
}
