import type { FormField } from "@/generated/prisma/client";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { sameWording } from "./same-wording";

export interface Rewording {
  before: { question: string; label: string | null; choices?: Record<string, string> };
  after: { question: string; label: string | null; choices?: Record<string, string> };
}

// What a save changes in the wording of a question: its label, and the wording of choices that keep their stored value. Null when it reads the
// same. ID numbers in a text are masked. The result goes into the audit entry, which is how a response from before the wording was kept can tell that a question was edited.
export function describeRewording(before: Pick<FormField, "key" | "label" | "options">, after: Pick<FormField, "label" | "options">): Rewording | null {
  const later = new Map(readFieldOptions(after.options).map((choice) => [choice.value, choice.label]));
  const changed = readFieldOptions(before.options).filter((choice) => later.has(choice.value) && !sameWording(choice.label, later.get(choice.value)!));
  if (sameWording(before.label, after.label) && changed.length === 0) return null;
  const side = (label: string | null, choices: [string, string][]) => ({
    question: before.key,
    label: label === null ? null : maskIdText(label),
    ...(choices.length > 0 ? { choices: Object.fromEntries(choices.map(([value, text]) => [value, maskIdText(text)])) } : {}),
  });
  return {
    before: side(before.label, changed.map((choice) => [choice.value, choice.label])),
    after: side(after.label, changed.map((choice) => [choice.value, later.get(choice.value)!])),
  };
}
