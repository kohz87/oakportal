import { z } from "zod";

// Why a version of a template or a standard clause was stored (the reason column), with the words History shows.
export const TEMPLATE_VERSION_REASON_LABELS = {
  // The text that was there before history began, stored by the first change after it.
  before_history: "Before history began",
  created: "Created",
  saved: "Saved",
  field_types: "Question types changed",
  word_file: "Word file replaced",
  published: "Published",
  restored: "Restored",
  duplicated: "Duplicated",
  composed: "Made from sections",
  converted: "Converted from Word",
} as const;

export type TemplateVersionReason = keyof typeof TEMPLATE_VERSION_REASON_LABELS;
export const TEMPLATE_VERSION_REASONS = Object.keys(TEMPLATE_VERSION_REASON_LABELS) as TemplateVersionReason[];
export const templateVersionReasonSchema = z.enum(TEMPLATE_VERSION_REASONS);
