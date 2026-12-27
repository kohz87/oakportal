import type { ScopedTx } from "@/lib/db/scoped-types";
import { isRecord } from "@/lib/db/is-record";
import { ConflictError } from "@/lib/errors";
import { halfMadeDrafts } from "@/server/generation/signing/half-made-drafts";

// Refuses a made document that is in another draft envelope already, or that a half-made one was begun for: it is never in two, so nobody is asked to sign it twice. db: the transaction that adds it, which holds the document's row
// (lockGeneratedDocument), so that two at the same moment cannot both pass; everything is read through it. envelopeId: the one it goes in; null for a new one.
export async function assertInNoOtherDraft(db: Pick<ScopedTx, "generatedDocument"> & Parameters<typeof halfMadeDrafts>[0], generatedDocumentIds: readonly string[], envelopeId: string | null): Promise<void> {
  if (generatedDocumentIds.length === 0) return;
  const rows = await db.generatedDocument.findMany({ where: { id: { in: [...generatedDocumentIds] } }, select: { id: true, title: true, metadata: true } });
  // Its PDF in the vault is the same document.
  const documents = rows.map(({ id, title, metadata }) => ({ id, title, vaultDocumentId: isRecord(metadata) && typeof metadata.vaultDocumentId === "string" ? metadata.vaultDocumentId : null }));
  const inVault = documents.flatMap(({ vaultDocumentId }) => vaultDocumentId ?? []);
  const link = await db.esigningEnvelopeDocument.findFirst({
    where: { ...(envelopeId === null ? {} : { envelopeId: { not: envelopeId } }), envelope: { status: "DRAFT", deletedAt: null }, OR: [{ generatedDocumentId: { in: documents.map(({ id }) => id) } }, { vaultDocumentId: { in: inVault } }] },
    orderBy: { createdAt: "asc" },
    select: { envelopeId: true, generatedDocumentId: true, vaultDocumentId: true },
  });
  const half = link ? null : [...(await halfMadeDrafts(db, documents.map(({ id }) => id)))].find(([id]) => id !== envelopeId);
  const other = link?.envelopeId ?? half?.[0];
  if (other === undefined) return;
  const { title } = await db.esigningEnvelope.findFirstOrThrow({ where: { id: other }, select: { title: true } });
  const document = documents.find(({ id, vaultDocumentId }) => (link ? id === link.generatedDocumentId || (vaultDocumentId !== null && vaultDocumentId === link.vaultDocumentId) : half?.[1].includes(id)));
  throw new ConflictError("“" + (document?.title ?? "This document") + "” is in the draft envelope “" + title + "” already. Finish that one, or take the document out of it first.");
}
