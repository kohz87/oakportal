import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

export type AiReviewSection =
  | { title: string; type: "text"; content: string; items: string[]; entries: { label: string; value: string }[] }
  | { title: string; type: "bullet_list"; content: null; items: string[]; entries: { label: string; value: string }[] }
  | { title: string; type: "key_value"; content: null; items: string[]; entries: { label: string; value: string }[] };

export interface AiReview {
  status: "queued" | "processing" | "completed" | "failed";
  reviewRequired: boolean;
  severity: "low" | "medium" | "high" | null;
  summary: string | null;
  tags: string[];
  sections: AiReviewSection[];
  model: string | null;
  // Set on a review an automation wrote here; null on one the old system stored.
  runKey: string | null;
  warningSignature: string | null;
  resolvedWarningSignature: string | null;
  resolvedAt: string | null;
  resolvedReason: string | null;
  processedAt: string | null;
  attachmentCount: number;
  unsupportedAttachmentNames: string[];
  omittedAttachmentNames: string[];
  error: string | null;
}

// The review stored in metadata.aiReview (by an automation here, or by the old system), read with its limits. Read only: nothing is rewritten.
// Returns null for no review, the legacy shape (riskLevel / warnings / recommendedActions), or an unknown status. Never throws.
export function readAiReview(metadata: unknown): AiReview | null {
  const review = asJsonRecord(asJsonRecord(metadata).aiReview);
  if (Object.keys(review).length === 0) return null;
  const legacy = ("riskLevel" in review || "warnings" in review || "recommendedActions" in review) && !("severity" in review || "tags" in review || "sections" in review);
  if (legacy) return null;
  const status = review.status;
  if (status !== "queued" && status !== "processing" && status !== "completed" && status !== "failed") return null;

  const text = (value: unknown, max: number): string | null => (typeof value === "string" ? value.trim().slice(0, max) || null : null);
  const list = (value: unknown, maxItems: number, maxLength: number): string[] =>
    Array.isArray(value)
      ? value.flatMap((entry) => (typeof entry === "string" && entry.trim() !== "" ? [entry.trim().slice(0, maxLength)] : [])).slice(0, maxItems)
      : [];
  const entriesOf = (value: unknown): { label: string; value: string }[] =>
    Array.isArray(value)
      ? value.flatMap((raw) => {
          const entry = asJsonRecord(raw);
          const label = text(entry.label, 120);
          const shown = text(entry.value, 1000);
          return label && shown ? [{ label, value: shown }] : [];
        })
      : [];

  // Sections of a type this reader knows, with content, and never Oakcloud's hidden "recommended actions" section.
  const sections: AiReviewSection[] = [];
  if (Array.isArray(review.sections)) {
    for (const raw of review.sections) {
      const section = asJsonRecord(raw);
      const title = text(section.title, 120)?.replace(/\s+/g, " ");
      if (!title || /^recommended actions?$/i.test(title)) continue;
      const type = section.type;
      if (type === "text") {
        const content = text(section.content, 4000);
        if (content) sections.push({ title, type, content, items: [], entries: [] });
      } else if (type === "bullet_list") {
        const items = list(section.items, 20, 500);
        if (items.length > 0) sections.push({ title, type, content: null, items, entries: [] });
      } else if (type === "key_value") {
        const entries = entriesOf(section.entries);
        if (entries.length > 0) sections.push({ title, type, content: null, items: [], entries });
      }
      if (sections.length >= 8) break;
    }
  }

  const severity = review.severity === "low" || review.severity === "medium" || review.severity === "high" ? review.severity : null;
  return {
    status,
    reviewRequired: review.reviewRequired === true,
    severity,
    summary: text(review.summary, 4000),
    tags: list(review.tags, 12, 120),
    sections,
    model: text(review.model, 120),
    runKey: text(review.runKey, 128),
    warningSignature: text(review.warningSignature, 128),
    resolvedWarningSignature: text(review.resolvedWarningSignature, 128),
    resolvedAt: text(review.resolvedAt, 64),
    resolvedReason: text(review.resolvedReason, 2000),
    processedAt: text(review.processedAt, 64),
    attachmentCount: typeof review.attachmentCount === "number" && Number.isFinite(review.attachmentCount) ? Math.max(0, Math.trunc(review.attachmentCount)) : 0,
    unsupportedAttachmentNames: list(review.unsupportedAttachmentNames, 20, 240),
    omittedAttachmentNames: list(review.omittedAttachmentNames, 20, 240),
    error: text(review.error, 1000),
  };
}
