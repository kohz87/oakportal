import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { ValidationError } from "@/lib/errors";
import { readEnvelopeFieldValues } from "./read-envelope-field-values";
import { readPlaceholderValues } from "./read-placeholder-values";
import type { CompanySource } from "./parse-company-source";

// The one value a source gives for a field, or null when it gives nothing (a blank). Two different values from signers or documents, and a
// source this build cannot read yet, are refused with a plain sentence: nothing is guessed.
export async function companySourceValue(
  ctx: Ctx,
  input: { source: CompanySource; label: string; envelopeId: string; completedAt: Date | null },
): Promise<string | null> {
  const source = input.source;
  if (source.kind === "const") return source.text;
  if (source.kind === "completedAt") {
    if (!input.completedAt) throw new ValidationError("This signing has no completion time, so the date for " + input.label + " is not known.");
    return singaporeDayKey(input.completedAt);
  }
  if (source.kind === "answer") {
    throw new ValidationError("Taking " + input.label + " from a form answer is not available yet. Change its source in the step.");
  }
  const values =
    source.kind === "envelopeField"
      ? await readEnvelopeFieldValues(ctx, input.envelopeId, source.label)
      : await readPlaceholderValues(ctx, input.envelopeId, source.key);
  if (values.length === 0) return null;
  if (values.length > 1) {
    throw new ValidationError("The values for " + input.label + " do not agree, so no change was suggested for it. Check the signing and try again.");
  }
  return values[0]!;
}
