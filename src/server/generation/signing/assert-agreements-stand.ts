import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { joinNames } from "@/lib/labels/join-names";
import { readItemAgreement } from "../agreement/read-item-agreement";
import { EnvelopeStop } from "./envelope-stop";
import type { BatchDocument } from "./load-batch-company";

// Refuses an envelope with a document whose service agreement was cancelled after it was made: nobody should sign it.
export async function assertAgreementsStand(ctx: Ctx, documents: readonly Pick<BatchDocument, "id" | "title" | "configuration">[]): Promise<void> {
  const made = documents.map(({ id, title, configuration }) => ({ id, title, agreementId: readItemAgreement(configuration) }));
  const cancelled = await getScopedDb(ctx).serviceAgreement.findMany({ where: { id: { in: made.flatMap(({ agreementId }) => agreementId ?? []) }, status: "CANCELLED" }, select: { id: true } });
  const off = made.filter(({ agreementId }) => cancelled.some(({ id }) => id === agreementId));
  if (off.length === 0) return;
  throw new EnvelopeStop("cancelled", "The service agreement of " + joinNames(off.map(({ title }) => title)) + " was cancelled, so no envelope was made. Generate the document again and choose another agreement.", off.map(({ id }) => id));
}
