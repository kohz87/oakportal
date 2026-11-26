import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { discardSpecimenFile } from "./discard-specimen-file";
import { ownUserId } from "./own-user-id";
import { removeSpecimenSchema } from "./schemas";
import { specimenField } from "./specimen-field";

// Removes the person's own saved signature or initials. Removing something that is not saved does nothing.
export async function removeSignatureSpecimen(ctx: Ctx, input: unknown): Promise<{ removed: boolean }> {
  const { kind } = parseOrThrow(removeSpecimenSchema, input);
  const userId = ownUserId(ctx);
  const field = specimenField(kind);
  const fileId = await getScopedDb(ctx).$transaction(async (tx) => {
    const existing = await tx.signatureSpecimen.findFirst({ where: { userId } });
    const current = existing ? existing[field] : null;
    if (!existing || !current) return null;
    await tx.signatureSpecimen.update({ where: { id: existing.id }, data: { [field]: null } });
    await writeAudit(tx, ctx, {
      action: "SIGNATURE_SPECIMEN_REMOVED",
      resource: "signature-specimen",
      resourceId: userId,
      summary: "Removed " + (kind === "signature" ? "signature" : "initials") + " specimen",
    });
    return current;
  });
  await discardSpecimenFile(ctx, fileId);
  return { removed: fileId !== null };
}
