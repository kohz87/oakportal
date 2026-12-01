import { z } from "zod";

export const REVEAL_REASON_MIN = 5;
export const REVEAL_REASON_MAX = 200;

// Why a person needs to see a full ID number: trimmed free text, kept in the audit entry for the reveal.
export const revealReasonSchema = z
  .string({ error: "Say why you need the full ID number." })
  .trim()
  .min(REVEAL_REASON_MIN, "Give a reason of at least " + REVEAL_REASON_MIN + " characters.")
  .max(REVEAL_REASON_MAX, "Keep the reason to " + REVEAL_REASON_MAX + " characters or fewer.");
