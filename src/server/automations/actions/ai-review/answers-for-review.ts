import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { answerChoicesFor } from "@/server/forms/answer-choices-for";
import type { AnswerField } from "@/server/forms/answer-types";
import { responseAnswerText } from "@/server/forms/response-answer-text";
import { shownValue } from "./shown-value";
import { withoutDataText } from "./without-data-text";

export interface ReviewAnswer {
  key: string;
  label: string;
  type: string;
  required: boolean;
  value: string | string[];
}

// A question with its stored "options" column, which holds the wording of its choices.
export type ReviewField = AnswerField & { options?: unknown };

// Questions that hold no answer for the reviewer: layout, hidden values, and file uploads (their names are listed as attachments instead).
const LAYOUT_TYPES: readonly string[] = ["PAGE_BREAK", "PARAGRAPH", "HTML", "HIDDEN", "FILE_UPLOAD"];

// The answers the model may see, in the words the response page shows (choice labels, Other text, nested picks, rows of a list).
// An ID number is shown only as its mask: the stored { masked, encrypted } pair is read for the mask and nothing else, and the
// encrypted half is never read, decrypted or sent. Free text, Other text and row cells are scanned for ID numbers too. A signature,
// drawn or typed, is only "Provided". A value of an unknown shape is left out.
export function answersForReview(fields: readonly ReviewField[], answers: Record<string, unknown>): ReviewAnswer[] {
  const out: ReviewAnswer[] = [];
  for (const field of fields) {
    if (LAYOUT_TYPES.includes(field.type)) continue;
    const stored = withoutDataText(answers[field.key]);
    let value: string | string[] | null;
    if (field.type === "SIGNATURE") value = shownValue(field.isIdNumber, stored) === null ? null : "Provided";
    else if (field.isIdNumber) value = shownValue(true, stored);
    // A bare number or a "provided" marker has no page wording, so it falls back to the plain reading.
    else value = maskIdText(responseAnswerText(maskIdJson(stored), field.type, answerChoicesFor(field, fields))) || shownValue(false, stored);
    if (value === null) continue;
    out.push({ key: field.key, label: (field.label ?? field.key).slice(0, 240), type: field.type, required: field.isRequired, value });
  }
  return out;
}
