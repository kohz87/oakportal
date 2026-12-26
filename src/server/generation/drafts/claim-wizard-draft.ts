import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { DraftClashError } from "./draft-clash-error";

/** A saved draft as a page has it: seenAt is when that page last read or saved it. */
export type SeenDraft = { id: string; seenAt: string };

// Takes away the draft a batch is started from, in the transaction that makes the batch: only the version the page has, and only once. Refuses, and so makes nothing, when another window saved it since, made its
// documents or discarded it.
export async function claimWizardDraft(tx: ScopedTx, ctx: Ctx, { id, seenAt }: SeenDraft, batchId: string): Promise<void> {
  const userId = ctx.userId ?? "";
  const row = await tx.generationWizardDraft.findFirst({ where: { id, userId }, select: { title: true } });
  const { count } = await tx.generationWizardDraft.deleteMany({ where: { id, userId, updatedAt: new Date(seenAt) } });
  if (count !== 1) throw new DraftClashError(row ? "changed" : "gone");
  await writeAudit(tx, ctx, { action: "WIZARD_DRAFT_COMPLETED", resource: "generation", resourceId: id, summary: "Removed the draft after generating: " + (row?.title ?? ""), after: { batchId } });
}
