import { EFFECTIVE_DATE_KEY, isSigningWords } from "@/lib/templates/agreement/is-signing-words";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { parseTimeInput } from "@/lib/time/parse-time-input";
import { TIME_MESSAGE } from "@/lib/time/time-message";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { FieldSpec } from "./field-spec";

// Why a typed value cannot be used, or null. A blank value is never a problem here (required values are checked elsewhere). An
// inferred type never blocks: a guessed "fee" type must still take "waived". A code is refused in any; the text for the resolutions has its own check (typed-link-problem.ts).
export function fieldValueProblem(spec: FieldSpec, value: string): string | null {
  const typed = value.trim();
  const code = spec.key === RESOLUTIONS_TEXT_KEY ? null : typedCodeProblem(typed);
  if (code || !typed || spec.source === "inferred") return code;
  if (spec.type === "date") return isoFromText(typed) || (spec.key === EFFECTIVE_DATE_KEY && isSigningWords(typed)) ? null : "Enter a date like 1 Dec 2026.";
  if (spec.type === "time") return parseTimeInput(typed) ? null : TIME_MESSAGE;
  if (spec.type === "number" || spec.type === "currency" || spec.type === "fee") {
    const body = typed.replace(/^S\$/i, "").replace(/,/g, "").trim();
    return /^[+-]?\d+(\.\d+)?$/.test(body) ? null : "Enter a number.";
  }
  if (spec.type === "choice") {
    return spec.choices.some((choice) => choice.value === typed) ? null : "Choose one of the options.";
  }
  return null;
}
