import { ValidationError } from "@/lib/errors";
import { aiReviewReplySchema } from "./ai-review-reply-schema";
import { normalizeAiReviewSections, type StoredReviewSection } from "./normalize-ai-review-sections";

export interface ParsedAiReview {
  reviewRequired: boolean;
  severity: "low" | "medium" | "high" | null;
  summary: string | null;
  tags: string[];
  sections: StoredReviewSection[];
}

export const AI_REPLY_UNREADABLE = "The AI reply could not be read. Retry the step to ask again.";

// Reads the model's reply: the JSON object inside the text (code fences and words around it are allowed), checked against Oakcloud's limits.
// Anything else is a permanent error, so the step goes to Needs attention instead of asking the model again.
export function parseAiReviewReply(text: string): ParsedAiReview {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new ValidationError(AI_REPLY_UNREADABLE);
  let json: unknown;
  try {
    json = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new ValidationError(AI_REPLY_UNREADABLE);
  }
  const parsed = aiReviewReplySchema.safeParse(json);
  if (!parsed.success) throw new ValidationError(AI_REPLY_UNREADABLE);
  const data = parsed.data;
  return {
    reviewRequired: data.reviewRequired,
    severity: data.severity ?? null,
    summary: data.summary ?? null,
    tags: data.tags ?? [],
    sections: normalizeAiReviewSections(data.sections ?? []),
  };
}
