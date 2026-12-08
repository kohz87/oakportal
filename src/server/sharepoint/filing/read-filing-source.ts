import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { readGeneratedPdf } from "./read-generated-pdf";
import { readSignedCopy } from "./read-signed-copy";

// The bytes a filing was queued for: the finalised PDF of a generated document, or the signed copy of an envelope document.
export async function readFilingSource(ctx: Ctx, row: EsigningSharePointFiling): Promise<Uint8Array> {
  return row.generatedDocumentId ? await readGeneratedPdf(ctx, row) : await readSignedCopy(ctx, row);
}
