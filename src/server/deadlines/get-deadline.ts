import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assembleDeadlineRows } from "./assemble-deadline-rows";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { deadlineIdSchema } from "./schemas";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// One occurrence with its names, timing and the proof file when it was closed with one.
export async function getDeadline(ctx: Ctx, input: unknown) {
  const { deadlineId } = parseOrThrow(deadlineIdSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const scoped = getScopedDb(ctx);
  const occurrence = await findDeadlineOrThrow(scoped, deadlineId);
  const [row] = await assembleDeadlineRows(ctx, scoped, [occurrence], storedDayKey(sgToday()));
  if (!row) throw new NotFoundError("Deadline not found.");
  const proofFile = occurrence.closedProofFileId
    ? await scoped.storedFile.findFirst({
        where: { id: occurrence.closedProofFileId },
        select: { id: true, name: true, mimeType: true, sizeBytes: true },
      })
    : null;
  return { ...row, proofFile };
}
