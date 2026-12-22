import { codeLabel } from "@/lib/labels/code-label";
import { DOCUMENT_VERSION_REASON_LABELS, documentVersionReasonSchema } from "./document-version-reason";

// What made a version of a document, in words: "Saved", "Restored version 3".
export function documentVersionLabel(reason: string, restoredFrom: number | null): string {
  if (restoredFrom !== null) return "Restored version " + restoredFrom;
  const known = documentVersionReasonSchema.safeParse(reason).data;
  return known ? DOCUMENT_VERSION_REASON_LABELS[known] : codeLabel(reason.toUpperCase());
}
