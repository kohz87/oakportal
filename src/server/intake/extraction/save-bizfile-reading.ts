import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { BizfileExtraction } from "./bizfile-extraction-schema";
import { AI_PROVIDER_LABEL } from "./extraction-constants";

// Keeps a successful reading: the extraction row and the document cache. Callers write their own audit entry.
export async function saveBizfileReading(
  tx: ScopedTx,
  ctx: Ctx,
  input: { documentId: string; extracted: BizfileExtraction; model: string },
): Promise<{ extractionId: string }> {
  const { documentId, extracted, model } = input;
  const now = new Date();
  const json = toInputJsonObject(extracted);
  const extraction = await tx.documentExtraction.create({
    data: {
      workspaceId: ctx.workspaceId,
      documentId,
      provider: AI_PROVIDER_LABEL,
      model,
      status: "SUCCEEDED",
      extractedFields: json,
      completedAt: now,
    },
  });
  await tx.document.update({
    where: { id: documentId },
    data: { extractedAt: now, extractionStatus: "SUCCEEDED", extractionError: null, extractedData: json },
  });
  return { extractionId: extraction.id };
}
