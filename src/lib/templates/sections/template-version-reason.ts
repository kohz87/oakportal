import { z } from "zod";

// Why a version of a template or a standard clause was stored (the reason column), with the words History shows.
export const TEMPLATE_VERSION_REASON_LABELS = {
  // The text that was there before history began, stored by the first change after it.
  before_history: "Before history began",
  created: "Created",
  saved: "Saved",
  field_types: "Question types changed",
  resolutions: "Resolutions changed",
  word_file: "Word file replaced",
  published: "Published",
  restored: "Restored",
  duplicated: "Duplicated",
  composed: "Made from sections",
  // A section of it became a standard clause while another template was made from it.
  shared: "Section made a standard clause",
  converted: "Converted from Word",
  // details: switchRecordSchema.
  switched_on: "Turned on in place of the Word template",
  // Somebody corrected by hand what an older converter had not carried over, and closed the note about it.
  conversion_checked: "Dates and capitals corrected by hand",
} as const;

export type TemplateVersionReason = keyof typeof TEMPLATE_VERSION_REASON_LABELS;
export const TEMPLATE_VERSION_REASONS = Object.keys(TEMPLATE_VERSION_REASON_LABELS) as TemplateVersionReason[];
export const templateVersionReasonSchema = z.enum(TEMPLATE_VERSION_REASONS);
