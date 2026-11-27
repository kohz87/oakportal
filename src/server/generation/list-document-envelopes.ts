import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLiveDocument } from "./load-live-document";
import { documentRefSchema } from "./schemas";
import { effectiveEnvelopeStatus } from "@/server/esigning/effective-envelope-status";

export interface DocumentEnvelopeRow {
  id: string;
  title: string;
  status: string;
  createdAt: Date;
  completedAt: Date | null;
}

// The e-signing envelopes made from this generated document, newest first. Needs generation read and e-signing read.
export async function listDocumentEnvelopes(ctx: Ctx, input: unknown): Promise<DocumentEnvelopeRow[]> {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  await requirePermission(ctx, "esigning", "read");
  await loadLiveDocument(ctx, documentId);
  const scoped = getScopedDb(ctx);
  const links = await scoped.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId: documentId },
    select: { envelopeId: true },
  });
  const ids = [...new Set(links.map((link) => link.envelopeId))];
  if (ids.length === 0) return [];
  const now = new Date();
  const rows = await scoped.esigningEnvelope.findMany({
    where: { id: { in: ids }, deletedAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, title: true, status: true, expiresAt: true, createdAt: true, completedAt: true },
  });
  return rows.map(({ expiresAt, ...row }) => ({ ...row, status: effectiveEnvelopeStatus({ status: row.status, expiresAt }, now) }));
}
