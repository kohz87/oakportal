import { signAnchorsSchema, type SignAnchor } from "@/lib/pdf/sign-anchor-schema";

// Where the signature blocks of a document stand in its stored PDF. None when the places kept were read from another file, are damaged, or
// were never read, so a box is never placed by the page of an older print.
export function readDocumentAnchors(doc: { pdfFileId: string | null; signAnchors: unknown }): SignAnchor[] {
  const parsed = signAnchorsSchema.safeParse(doc.signAnchors);
  return parsed.success && parsed.data.pdfFileId === doc.pdfFileId ? parsed.data.anchors : [];
}
