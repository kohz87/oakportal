import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { signUnderLock, type SignOutcome, type SignUnderLockInput } from "./sign-under-lock";

const MAX_ATTEMPTS = 3;

// Signs for one person, in one transaction. A new signature ID that another signature already has (the database refuses it) undoes everything, and it is done again
// with another ID.
export async function signEnvelope(ctx: Ctx, input: SignUnderLockInput): Promise<SignOutcome> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await getScopedDb(ctx).$transaction((tx) => signUnderLock(tx, ctx, input));
    } catch (err) {
      if ((err as { code?: string }).code === "P2002" && attempt < MAX_ATTEMPTS) continue;
      throw err;
    }
  }
}
