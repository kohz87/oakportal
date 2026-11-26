import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";
import type { CompletionBundle } from "./load-completion-bundle";
import { readSourceDocument } from "./read-source-document";
import { stampSignedPdf, type StampPlacement } from "./stamp-signed-pdf";

// Builds the signed PDF of one envelope document: every filled field is drawn at its position.
export async function stampEnvelopeDocument(
  ctx: Ctx,
  bundle: CompletionBundle,
  documentId: string,
): Promise<{ bytes: Uint8Array; originalBytes: Uint8Array }> {
  const doc = bundle.documents.find((d) => d.id === documentId);
  if (!doc) throw new Error("Document not in envelope.");
  const originalBytes = await readSourceDocument(ctx, doc);
  const placements: StampPlacement[] = [];
  const signatureCache = new Map<string, Uint8Array>();
  for (const def of bundle.fieldDefinitions.filter((f) => f.documentId === documentId)) {
    const value = bundle.values.find((v) => v.fieldDefinitionId === def.id);
    if (!value) continue;
    const box = {
      pageNumber: def.pageNumber,
      xPercent: def.xPercent,
      yPercent: def.yPercent,
      widthPercent: def.widthPercent,
      heightPercent: def.heightPercent,
    };
    if (value.signatureFileId) {
      let png = signatureCache.get(value.signatureFileId);
      if (!png) {
        png = (await readStoredFile(ctx, value.signatureFileId)).bytes;
        signatureCache.set(value.signatureFileId, png);
      }
      placements.push({ ...box, kind: "image", png });
      continue;
    }
    const text = def.type === "CHECKBOX" ? (value.value === "on" ? "X" : "") : (value.value ?? "");
    if (text === "") continue;
    placements.push({ ...box, kind: "text", text });
  }
  const bytes = await stampSignedPdf(originalBytes, placements);
  return { bytes, originalBytes };
}

