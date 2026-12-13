import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { HOUR_MS } from "@/lib/time/ms-constants";
import { discardDraftFiles } from "./discard-draft-files";
import { DRAFT_FILE_NAMES } from "./draft-value-where";

// Removes draft picture files over an hour old that nothing uses. These are left behind only when a save or a sign crashed
// between storing a file and recording it. Returns how many were removed. Caller: the expiry job.
export async function sweepDraftFiles(ctx: Ctx, now: Date): Promise<number> {
  const files = await getScopedDb(ctx).storedFile.findMany({
    where: { name: { in: DRAFT_FILE_NAMES }, createdAt: { lt: new Date(now.getTime() - HOUR_MS) }, esigningSignatureValues: { none: {} } },
    select: { id: true },
  });
  return discardDraftFiles(ctx, files.map((file) => file.id));
}
