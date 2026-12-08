import type { EsigningSharePointFiling } from "@/generated/prisma/client";

// Where a filing's audit entries belong: the generated document, or the envelope.
export function filingAuditTarget(row: Pick<EsigningSharePointFiling, "envelopeId" | "generatedDocumentId">): { resource: string; resourceId: string | undefined } {
  return row.generatedDocumentId ? { resource: "generation", resourceId: row.generatedDocumentId } : { resource: "esigning", resourceId: row.envelopeId ?? undefined };
}
