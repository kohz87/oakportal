import { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { dateInLook } from "./date-in-look";
import { readDateInput } from "@/components/ui/date-input-read";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";

// What somebody most likely means to ask when they make a field of these words, with the words as its usual answer the way its box holds it: "S$1,200" is an amount, "3" a number, "5 January 2027" a date. look: how a date is written there, in the order of the looks to choose from (asked-date-looks.ts), when it is not the first. before: what stays in the text in front of
// the field, for an amount prints without its currency.
export function kindOfWords(words: string): Pick<FieldDefinition, "type" | "usual"> & { before?: string; look?: number } {
  const text = words.trim();
  if (text === "") return { type: "text" };
  const money = /^((?:S\$|SGD|\$)\s*)(\d[\d,]*(?:\.\d+)?)$/i.exec(text);
  if (money) return { type: "currency", usual: money[2]!, before: money[1]! };
  if (/^\d[\d,]*(\.\d+)?$/.test(text)) return { type: "number", usual: text };
  const day = /\d/.test(text) ? readDateInput(text) : null;
  if (day) {
    const look = ASKED_DATE_LOOKS.findIndex((one) => dateInLook(day, one).toLowerCase() === text.replace(/\s+/g, " ").toLowerCase());
    return { type: "date", usual: day, ...(look > 0 ? { look } : /\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\b/i.test(text) ? { look: 1 } : {}) };
  }
  return { type: text.length > 100 ? "textarea" : "text", usual: text };
}
