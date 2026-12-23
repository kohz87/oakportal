import { signAnchorsSchema } from "@/lib/pdf/sign-anchor-schema";
import type { PrintMarks } from "@/lib/seal/print-marks";

// What the stored PDF of a document was printed with, or null when that is not known of this file.
export function readPrintMarks(doc: { pdfFileId: string | null; signAnchors: unknown }): PrintMarks | null {
  const { data } = signAnchorsSchema.safeParse(doc.signAnchors);
  return (data?.pdfFileId === doc.pdfFileId && data?.printed) || null;
}
