import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";
import { loadCurrentSignings } from "../load-current-signings";
import { envelopeLeftByBatch } from "./envelope-left-by-batch";

// half: the batch began it and was stopped, and nobody changed it since, so making it again for the same documents goes on with it.
export type OpenEnvelope = { envelopeId: string; half: boolean };

// The envelope each document is in now: a draft, one that is out for signing, or the one its text was signed in. One that is half made has every document it was begun for, also those that are not in it yet. A voided, declined or lapsed one leaves its documents free. Reads only; the
// caller has checked permission.
export async function openEnvelopesOf(ctx: Ctx, documentIds: readonly string[]): Promise<Map<string, OpenEnvelope>> {
  const db = getScopedDb(ctx);
  const ids = [...documentIds];
  if (ids.length === 0) return new Map();
  const open = { deletedAt: null, ...effectiveStatusWhere(["DRAFT", "SENT", "IN_PROGRESS"], new Date()) } as never;
  const [links, documents] = await Promise.all([
    db.esigningEnvelopeDocument.findMany({ where: { generatedDocumentId: { in: ids }, envelope: open }, orderBy: { createdAt: "asc" }, select: { generatedDocumentId: true, envelopeId: true } }),
    db.generatedDocument.findMany({ where: { id: { in: ids } }, select: { id: true, unfinalizedAt: true } }),
  ]);
  const begun = await db.esigningEnvelope.findMany({ where: { deletedAt: null, status: "DRAFT", metadata: { path: ["madeByBatch"], equals: false } }, select: { id: true } });
  const half = new Map<string, string[]>();
  for (const { id } of begun) {
    const left = envelopeLeftByBatch(ctx, id);
    const own = [...new Set([...(await left.intended()), ...links.filter(({ envelopeId }) => envelopeId === id).flatMap(({ generatedDocumentId }) => generatedDocumentId ?? [])])].filter((one) => ids.includes(one));
    if (own.length > 0 && (await left.untouched())) half.set(id, own);
  }
  const signed = await loadCurrentSignings(ctx, documents);
  return new Map([
    ...[...half].flatMap(([envelopeId, own]) => own.map((id) => [id, { envelopeId, half: true }] as const)),
    ...[...signed].map(([id, { envelopeId }]) => [id, { envelopeId, half: false }] as const),
    ...links.flatMap(({ generatedDocumentId, envelopeId }) => (generatedDocumentId ? [[generatedDocumentId, { envelopeId, half: half.has(envelopeId) }] as const] : [])),
  ]);
}
