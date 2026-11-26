import type { Prisma } from "@/generated/prisma/client";

// The processing record of a copy filed outside the upload flow (signed e-sign copies, seeded files). Nothing is left to
// extract, so it starts as done rather than queued. fileHash is the stored file's sha256 when known.
export function filedCopyProcessingData(
  workspaceId: string,
  documentId: string,
  fileHash: string | null,
): Prisma.ProcessingDocumentUncheckedCreateInput {
  return { workspaceId, documentId, fileHash, pipelineStatus: "EXTRACTION_DONE", uploadSource: "API" };
}
