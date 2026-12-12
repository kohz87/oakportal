import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storeFile } from "@/lib/storage/store-file";

export interface IssuedArtifactInput {
  envelopeId: string;
  documentId: string | null;
  kind: "SIGNED_DOCUMENT" | "CERTIFICATE" | "DOCUMENT_WITH_CERTIFICATE";
  version: number;
  name: string;
  bytes: Uint8Array;
  sourceDigests: Record<string, string>;
}

// Stores an issued PDF (signed copy, certificate, or signed copy with the certificate) and records its sha256, the fingerprint printed on the certificate.
export async function storeIssuedArtifact(ctx: Ctx, input: IssuedArtifactInput) {
  const db = getScopedDb(ctx);
  const stored = await storeFile(ctx, { name: input.name, mimeType: "application/pdf", bytes: input.bytes });
  const sha256 = createHash("sha256").update(input.bytes).digest("hex");
  const artifact = await db.esigningIssuedArtifact.create({
    data: {
      workspaceId: ctx.workspaceId,
      envelopeId: input.envelopeId,
      documentId: input.documentId,
      storedFileId: stored.id,
      version: input.version,
      kind: input.kind,
      sha256,
      byteSize: input.bytes.byteLength,
      rendererVersion: 1,
      sourceDigests: input.sourceDigests as Prisma.InputJsonValue,
    },
  });
  return { artifact, storedFileId: stored.id, sha256 };
}
