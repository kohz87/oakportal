import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { readStoredFile } from "@/lib/storage/read-file";
import { sha256Hex } from "@/server/vault/sha256-hex";
import { FilingNeedsReview } from "./filing-needs-review";

// The PDF this generated-document filing was queued for: the stored file recorded at finalising, with the fingerprint and size taken then. A file that
// is gone or changed is not filed (a person decides), so what reaches SharePoint is exactly what was finalised.
export async function readGeneratedPdf(ctx: Ctx, row: EsigningSharePointFiling): Promise<Uint8Array> {
  if (!row.sourceStoredFileId) throw new FilingNeedsReview("The PDF this filing was made for is not recorded.");
  let bytes: Uint8Array;
  try {
    bytes = (await readStoredFile(ctx, row.sourceStoredFileId)).bytes;
  } catch (err) {
    if (err instanceof NotFoundError) throw new FilingNeedsReview("The PDF this filing was made for is no longer there.");
    throw err;
  }
  if ((row.sourceSize !== null && bytes.byteLength !== row.sourceSize) || (row.sourceSignedHash !== null && sha256Hex(bytes) !== row.sourceSignedHash)) {
    throw new FilingNeedsReview("The PDF changed since it was queued.");
  }
  return bytes;
}
