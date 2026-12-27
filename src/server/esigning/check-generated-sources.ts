import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { letterScopeProblem } from "@/server/generation/agreement/letter-scope-problem";
import { missingNoticeProblem } from "@/server/generation/missing-notice-problem";
import { letterAgreements } from "./letter-agreements";
import { signedSourceProblem } from "./signed-source-problem";

export type EnvelopeSource = { id: string; fileName: string; originalHash: string; generatedDocumentId: string | null; problem: string | null; toRead: boolean | null };

// An envelope's documents in order, each with why it cannot be sent as it stands (problem). A document made in Oakportal can
// have one, and a vault file that is in the recycle bin; uploads and SharePoint files are the envelope's own copies. The send passes its own transaction, so the check and the send are made
// together; hold the documents' locks first (lockGeneratedDocument). What a letter says of its scopes of work is looked at only without one, before it: a change of them unlocks the agreement's own letter,
// which the send does see.
export async function checkGeneratedSources(ctx: Ctx, envelopeId: string, client?: ScopedTx): Promise<EnvelopeSource[]> {
  const db = client ?? getScopedDb(ctx);
  const rows = await db.esigningEnvelopeDocument.findMany({
    where: { envelopeId },
    select: { id: true, fileName: true, originalHash: true, generatedDocumentId: true, vaultDocumentId: true, toRead: true },
    orderBy: { sortOrder: "asc" },
  });
  const vaultIds = rows.flatMap((row) => row.vaultDocumentId ?? []);
  const inVault = vaultIds.length === 0 ? [] : await db.document.findMany({ where: { id: { in: vaultIds }, deletedAt: null }, select: { id: true } });
  const ids = rows.flatMap((row) => row.generatedDocumentId ?? []);
  const documents = ids.length === 0 ? [] : await db.generatedDocument.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, status: true, deletedAt: true, pdfFileId: true, content: true, liveState: true } });
  const pdfIds = documents.flatMap((row) => row.pdfFileId ?? []);
  const files = pdfIds.length === 0 ? [] : await db.storedFile.findMany({ where: { id: { in: pdfIds } }, select: { id: true, sha256: true } });
  const letters = client || ids.length === 0 ? [] : await db.generatedDocument.findMany({ where: { id: { in: ids }, status: "FINALIZED", deletedAt: null }, select: { id: true, title: true, status: true, content: true, contentJson: true, liveState: true, metadata: true, docxFileId: true } });
  const scopes = new Map<string, string | null>();
  // A letter made in Generate documents that goes out for an agreement is compared with that one, as the agreement's own is.
  const agreements = letterAgreements(letters.length === 0 ? null : (await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { metadata: true } }))?.metadata);
  for (const letter of letters) {
    const agreementId = agreements[letter.id];
    scopes.set(letter.id, await letterScopeProblem(ctx, letter, typeof agreementId === "string" ? agreementId : undefined));
  }
  const missing = new Map<string, string | null>();
  for (const document of documents) missing.set(document.id, await missingNoticeProblem(db, document));
  return rows.map(({ vaultDocumentId, ...row }) => {
    if (vaultDocumentId && !inVault.some((one) => one.id === vaultDocumentId)) return { ...row, problem: signedSourceProblem(row.fileName, row.originalHash, null) };
    if (!row.generatedDocumentId) return { ...row, problem: null };
    const document = documents.find((item) => item.id === row.generatedDocumentId);
    const pdfSha256 = files.find((file) => file.id === document?.pdfFileId)?.sha256 ?? null;
    return { ...row, problem: signedSourceProblem(row.fileName, row.originalHash, document ? { status: document.status, deletedAt: document.deletedAt, pdfSha256 } : null) ?? missing.get(row.generatedDocumentId) ?? scopes.get(row.generatedDocumentId) ?? null };
  });
}
