// Swaps each drawn-signature mark in a response's answers for the PNG data URL. Other answers are returned unchanged.
import { UX_SIGNATURE_MARK } from "./ux-form-types";

export function fillAnswerMarks(answers: Record<string, unknown>, signaturePng: string): Record<string, unknown> {
  const filled: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(answers)) {
    filled[key] = value === UX_SIGNATURE_MARK ? signaturePng : value;
  }
  return filled;
}
