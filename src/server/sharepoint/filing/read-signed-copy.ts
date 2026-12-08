import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { FilingNeedsReview } from "./filing-needs-review";

// The signed PDF this filing was queued for: the issued copy with the fingerprint recorded at queue time. A copy that is gone or changed is
// not filed (a person decides), so what reaches SharePoint is always exactly what was signed.
export async function readSignedCopy(ctx: Ctx, row: EsigningSharePointFiling): Promise<Uint8Array> {
  if (!row.envelopeId || !row.envelopeDocumentId) throw new FilingNeedsReview("This filing is not for a signed copy.");
  const artifact = await getScopedDb(ctx).esigningIssuedArtifact.findFirst({
    where: { envelopeId: row.envelopeId, documentId: row.envelopeDocumentId, kind: "SIGNED_DOCUMENT", sha256: row.sourceSignedHash ?? "" },
    select: { storedFileId: true, byteSize: true },
  });
  if (!artifact) throw new FilingNeedsReview("The signed copy this filing was made for is no longer there.");
  const { bytes } = await readStoredFile(ctx, artifact.storedFileId);
  if (row.sourceSize !== null && bytes.byteLength !== row.sourceSize) throw new FilingNeedsReview("The signed copy changed since it was queued.");
  return bytes;
}
