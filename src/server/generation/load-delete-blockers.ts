// Why a generated document cannot be deleted yet: an e-signing envelope that is sent, in progress or completed, a draft envelope, a
// service agreement, or a task stage that points at it. Read only. The caller decides what to do with the answer.
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { EsigningEnvelopeStatus } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { addTaskBlockers } from "./add-task-blockers";

export interface DeleteBlocker {
  reason: string;
  /** Where the person can deal with it, when they may open that record. */
  link: { href: string; label: string } | null;
}

const ENVELOPE_STATUSES: EsigningEnvelopeStatus[] = ["DRAFT", "SENT", "IN_PROGRESS", "COMPLETED"];

const NON_DRAFT_WORDS: Record<string, string> = { SENT: "sent", IN_PROGRESS: "in progress", COMPLETED: "completed" };

// One blocker per document. A sent, in progress or completed envelope wins over a draft, then a service agreement, then a task. Without
// e-signing (or tasks) read the record is neither named nor linked, so the reason does not name something the person cannot open.
export async function loadDeleteBlockers(ctx: Ctx, documentIds: readonly string[], db?: ScopedTx): Promise<Map<string, DeleteBlocker>> {
  await requirePermission(ctx, "generation", "read");
  const blockers = new Map<string, DeleteBlocker>();
  if (documentIds.length === 0) return blockers;
  const scoped = db ?? getScopedDb(ctx);
  const ids = [...documentIds];
  const links = await scoped.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId: { in: ids } },
    select: { generatedDocumentId: true, envelopeId: true },
  });
  const envelopeIds = [...new Set(links.map((row) => row.envelopeId))];
  const envelopes = envelopeIds.length
    ? await scoped.esigningEnvelope.findMany({
        where: { id: { in: envelopeIds }, deletedAt: null, status: { in: ENVELOPE_STATUSES } },
        select: { id: true, title: true, status: true },
      })
    : [];
  const envelopeById = new Map(envelopes.map((envelope) => [envelope.id, envelope]));
  const canSeeEnvelopes = await hasPermission(ctx, "esigning", "read");
  // Rank: a sent, in progress or completed envelope (2) beats a draft (1); the first one found of a rank is kept.
  const ranked = new Map<string, { rank: number; blocker: DeleteBlocker }>();
  for (const link of links) {
    const envelope = envelopeById.get(link.envelopeId);
    if (!envelope || !link.generatedDocumentId) continue;
    const isDraft = envelope.status === "DRAFT";
    const rank = isDraft ? 1 : 2;
    const current = ranked.get(link.generatedDocumentId);
    if (current && current.rank >= rank) continue;
    const word = NON_DRAFT_WORDS[envelope.status] ?? "in use";
    const named = canSeeEnvelopes ? ' "' + envelope.title + '"' : "";
    const reason = isDraft
      ? "Used by " + (canSeeEnvelopes ? "the draft envelope" + named : "a draft envelope") + ". Remove it from that draft first."
      : "Used by " + (canSeeEnvelopes ? "the envelope" + named : "an envelope") + ", which is " + word + ".";
    const blocker: DeleteBlocker = {
      reason,
      link: canSeeEnvelopes ? { href: "/documents/esigning/" + encodeURIComponent(envelope.id), label: "Open the envelope" } : null,
    };
    ranked.set(link.generatedDocumentId, { rank, blocker });
  }
  for (const [documentId, entry] of ranked) blockers.set(documentId, entry.blocker);
  const agreements = await scoped.serviceAgreement.findMany({
    where: { generatedDocumentId: { in: ids } },
    select: { generatedDocumentId: true },
  });
  for (const agreement of agreements) {
    if (!blockers.has(agreement.generatedDocumentId)) {
      blockers.set(agreement.generatedDocumentId, {
        reason: "Used by a service agreement, so it cannot be deleted.",
        link: null,
      });
    }
  }
  await addTaskBlockers(ctx, scoped, ids, blockers);
  return blockers;
}
