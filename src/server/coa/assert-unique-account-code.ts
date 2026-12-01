import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";

const MESSAGE = "Another account already uses this code. Codes are unique across the whole chart of accounts. Choose another code.";

// An account code is used once in the whole chart, whether the other account covers every company or just one. The database only
// keeps each scope apart (per company, and for all companies), so this check covers the two together. excludeId skips the account being changed.
export async function assertUniqueAccountCode(ctx: Ctx, code: string, excludeId?: string): Promise<void> {
  const taken = await getScopedDb(ctx).chartOfAccount.findFirst({
    where: { code, deletedAt: null, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { id: true },
  });
  if (taken) throw new ConflictError(MESSAGE, { code: [MESSAGE] });
}
