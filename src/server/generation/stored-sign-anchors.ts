import { Prisma } from "@/generated/prisma/client";
import type { SignAnchor, SignAnchors } from "@/lib/pdf/sign-anchor-schema";

// What to write in signAnchors beside the PDF a document gets, so that the two always change together. Nothing is known about the signature
// blocks of a PDF without anchors (a Word document, an older one).
export function storedSignAnchors(pdfFileId: string | null, anchors: readonly SignAnchor[]): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (pdfFileId === null || anchors.length === 0) return Prisma.DbNull;
  return { pdfFileId, anchors: [...anchors] } satisfies SignAnchors;
}
