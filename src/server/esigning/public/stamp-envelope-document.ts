import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";
import type { CompletionBundle } from "./load-completion-bundle";
import { printedFieldText } from "./printed-field-text";
import { readSourceDocument } from "./read-source-document";
import type { FontReport } from "@/lib/pdf-fonts";
import { stampSignedPdf, type StampPlacement } from "./stamp-signed-pdf";

// Builds the signed PDF of one envelope document: every filled field is drawn at its position, a signature with its ID.
export async function stampEnvelopeDocument(
  ctx: Ctx,
  bundle: CompletionBundle,
  documentId: string,
  report?: FontReport,
): Promise<{ bytes: Uint8Array; originalBytes: Uint8Array }> {
  const doc = bundle.documents.find((d) => d.id === documentId);
  if (!doc) throw new Error("Document not in envelope.");
  const originalBytes = await readSourceDocument(ctx, doc);
  // The signers saw, and the certificate prints, the file as it was when added: stamp nothing that has changed since.
  if (createHash("sha256").update(originalBytes).digest("hex") !== doc.originalHash) {
    throw new Error("SOURCE_DIGEST_MISMATCH: " + doc.fileName + " has changed since it was added to the envelope.");
  }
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
      // Initials get no ID: their boxes are small and there may be one on every page.
      const signatureId = def.type === "SIGNATURE" ? (bundle.recipients.find((r) => r.id === def.recipientId)?.signatureId ?? null) : null;
      placements.push({ ...box, kind: "image", png, signatureId });
      continue;
    }
    const text = printedFieldText(def.type, value.value);
    if (text === "") continue;
    placements.push({ ...box, kind: "text", text });
  }
  const bytes = await stampSignedPdf(originalBytes, placements, report, bundle.envelope.certificateId);
  return { bytes, originalBytes };
}

