import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertProofFileAllowed } from "./assert-proof-file-allowed";
import { closeDeadline } from "./close-deadline";
import { discardProofFile } from "./discard-proof-file";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { closeDeadlineWithProofSchema } from "./schemas";

// Closes a deadline with a note, an uploaded proof file, or both, in one flow: permission and status are checked
// first, then the file is stored, then the deadline is closed. If the close fails the stored file is removed again.
// Agents cannot upload files; they may only propose a close with a note.
export async function closeDeadlineWithProof(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(closeDeadlineWithProofSchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const before = await findDeadlineOrThrow(getScopedDb(ctx), data.deadlineId);
  if (before.status !== "OPEN") throw new ConflictError("Only an open deadline can be marked as filed.");
  if (!data.proofFile) return closeDeadline(ctx, { deadlineId: data.deadlineId, proofNote: data.proofNote });
  if (ctx.actor === "agent") {
    throw new ValidationError("Agents cannot upload proof files.", { proofFile: ["Add a proof note instead."] });
  }
  assertProofFileAllowed(data.proofFile);
  const stored = await storeFile(ctx, data.proofFile);
  try {
    return await closeDeadline(ctx, { deadlineId: data.deadlineId, proofNote: data.proofNote, proofFileId: stored.id });
  } catch (err) {
    await discardProofFile(ctx, stored.id);
    throw err;
  }
}
