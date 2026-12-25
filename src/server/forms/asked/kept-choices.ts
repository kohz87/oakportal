import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { matchChoice } from "@/server/forms/match-choice";
import { stringsUnderKey } from "./strings-under-key";

// A list longer than this (countries, business activity codes) is not copied onto every response: only the choices picked are kept.
const LONG_LIST = 60;

// The choices of a question to keep with a response, each with its value, its wording and its nested choices, and how many were left out.
export function keptChoices(key: string, choices: readonly FieldChoice[], answers: Record<string, unknown>): { choices: unknown[]; leftOut: number } {
  const picked = choices.length > LONG_LIST ? stringsUnderKey(answers, key) : null;
  const kept = picked === null ? choices : choices.filter((choice) => picked.some((text) => matchChoice(text, [choice]) !== null));
  const toStored = (choice: FieldChoice): unknown => ({
    value: choice.value,
    label: choice.label,
    ...(choice.bodyHtml ? { bodyHtml: choice.bodyHtml } : {}),
    ...(choice.childOptions.length > 0 ? { childOptions: choice.childOptions.map(toStored) } : {}),
  });
  return { choices: kept.map(toStored), leftOut: choices.length - kept.length };
}
