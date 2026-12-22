import { z } from "zod";

// Why a version of a generated document was stored (the reason column), with the words History shows.
export const DOCUMENT_VERSION_REASON_LABELS = {
  // The text that was there before history began, stored by the first change after it.
  before_history: "Before history began",
  made: "Made",
  // A draft made again from its template, which replaces its text.
  remade: "Made again from the template",
  saved: "Saved",
  restored: "Restored",
  finalised: "Finalised",
  // An engagement letter whose values and agreement blocks were read again.
  refreshed: "Values refreshed",
} as const;

export type DocumentVersionReason = keyof typeof DOCUMENT_VERSION_REASON_LABELS;
export const DOCUMENT_VERSION_REASONS = Object.keys(DOCUMENT_VERSION_REASON_LABELS) as DocumentVersionReason[];
export const documentVersionReasonSchema = z.enum(DOCUMENT_VERSION_REASONS);
