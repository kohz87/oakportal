import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { isArgon2Hash } from "@/lib/auth/password/is-argon2-hash";

// After a good Argon2 sign-in the caller hashes the password with bcrypt (before opening the transaction,
// because hashing is slow) and passes it here. The update only applies if the stored hash is still the one
// that was checked. The audit entry never carries a password or a hash.
export async function upgradePasswordHash(
  tx: Prisma.TransactionClient,
  ctx: Ctx,
  user: { id: string },
  oldHash: string,
  newHash: string,
): Promise<void> {
  if (!isArgon2Hash(oldHash)) return;
  const changed = await tx.user.updateMany({
    where: { id: user.id, passwordHash: oldHash },
    data: { passwordHash: newHash },
  });
  if (changed.count !== 1) return;
  await writeAudit(tx, ctx, {
    action: "PASSWORD_HASH_UPGRADED",
    resource: "users",
    resourceId: user.id,
    summary: "Password hash upgraded from Argon2 to bcrypt",
  });
}
