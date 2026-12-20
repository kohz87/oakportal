import type { FormFieldType } from "@/generated/prisma/enums";
import type { AnswerChoices } from "./answer-choices";
import { answerPlainText } from "./answer-plain-text";
import { isClearedSlot } from "./repeat/is-cleared-slot";
import { isStoredIdSlot } from "./repeat/is-stored-id-slot";

// A list kept one slot per entry, as plain text: ID numbers show only their mask (never the encrypted text; an entry cleared
// of its ID shows nothing), and a list of choices per entry becomes one numbered line per entry. Null when the list is not one of these.
export function entryListText(value: readonly unknown[], type: FormFieldType | undefined, choices: AnswerChoices): string | null {
  if (value.some((slot) => isStoredIdSlot(slot) || isClearedSlot(slot))) {
    const masks = value.map((slot) => (isStoredIdSlot(slot) && typeof slot.masked === "string" ? slot.masked : typeof slot === "string" ? slot : ""));
    const shown = masks.map((mask, index) => ({ mask, number: index + 1 })).filter((entry) => entry.mask !== "");
    return shown.map((entry) => (masks.length > 1 ? entry.number + ". " + entry.mask : entry.mask)).join("\n");
  }
  if (value.some((slot) => Array.isArray(slot))) {
    const lines = value.map((slot) => (Array.isArray(slot) ? slot.filter((item): item is string => typeof item === "string").map((item) => answerPlainText(item, type, choices.choices)).join(", ") : typeof slot === "string" ? answerPlainText(slot, type, choices.choices) : ""));
    const shown = lines.map((line, index) => ({ line, number: index + 1 })).filter((entry) => entry.line !== "");
    return shown.map((entry) => (lines.length > 1 ? entry.number + ". " + entry.line : entry.line)).join("\n");
  }
  // One answer per entry of a repeating section (text, a number, a choice): one numbered line per entry that has one.
  if (type !== "MULTIPLE_CHOICE" && type !== "SIGNATURE" && value.length > 1 && value.every((slot) => typeof slot === "string" || slot === null || slot === undefined) && value.some((slot) => typeof slot === "string")) {
    const lines = value.map((slot, index) => ({ line: typeof slot === "string" ? answerPlainText(slot, type, choices.choices) : "", number: index + 1 })).filter((entry) => entry.line.trim() !== "");
    return lines.map((entry) => entry.number + ". " + entry.line).join("\n");
  }
  return null;
}
