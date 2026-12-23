import { Prisma } from "@/generated/prisma/client";
import type { SignAnchor, SignAnchors } from "@/lib/pdf/sign-anchor-schema";
import type { PrintMarks } from "@/lib/seal/print-marks";

// What to write in signAnchors beside the PDF a document gets, so that the two always change together: where its signature blocks stand, and what it was printed with. Nothing is
// known about the signature blocks of a PDF without anchors (a Word document, an older one).
export function storedSignAnchors(pdfFileId: string | null, anchors: readonly SignAnchor[], printed?: PrintMarks): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (pdfFileId === null || (anchors.length === 0 && !printed)) return Prisma.DbNull;
  return { pdfFileId, anchors: [...anchors], ...(printed ? { printed } : {}) } satisfies SignAnchors;
}
