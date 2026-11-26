import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { decodeSignaturePng } from "@/server/esigning/public/decode-signature-png";
import { normaliseSignaturePng } from "@/server/esigning/public/normalise-signature-png";
import { discardSpecimenFile } from "./discard-specimen-file";
import { ownUserId } from "./own-user-id";
import { saveSpecimenSchema } from "./schemas";
import { specimenField } from "./specimen-field";

// Saves the person's own signature or initials from a PNG data URL, replacing the earlier image of that kind.
// No permission resource applies: the specimen is the person's own, so the check is "signed-in person, own row".
export async function saveSignatureSpecimen(ctx: Ctx, input: unknown): Promise<{ saved: true }> {
  const { kind, dataUrl } = parseOrThrow(saveSpecimenSchema, input);
  const userId = ownUserId(ctx);
  const bytes = normaliseSignaturePng(decodeSignaturePng(dataUrl));
  const stored = await storeFile(ctx, { name: kind + ".png", mimeType: "image/png", bytes });
  const field = specimenField(kind);
  let replaced: string | null = null;
  try {
    replaced = await getScopedDb(ctx).$transaction(async (tx) => {
      const existing = await tx.signatureSpecimen.findFirst({ where: { userId } });
      if (existing) await tx.signatureSpecimen.update({ where: { id: existing.id }, data: { [field]: stored.id } });
      else await tx.signatureSpecimen.create({ data: { workspaceId: ctx.workspaceId, userId, [field]: stored.id } });
      await writeAudit(tx, ctx, {
        action: "SIGNATURE_SPECIMEN_SAVED",
        resource: "signature-specimen",
        resourceId: userId,
        summary: "Saved " + (kind === "signature" ? "signature" : "initials") + " specimen",
      });
      return existing ? existing[field] : null;
    });
  } catch (err) {
    await discardSpecimenFile(ctx, stored.id);
    throw err;
  }
  await discardSpecimenFile(ctx, replaced);
  return { saved: true };
}
