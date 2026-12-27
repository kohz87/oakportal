import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { recordFieldType } from "./record-field-type";

export const RECORD_CHANGE_MAX_LENGTH = 500;

// Why a value typed over the record's cannot be used, or null. Blank is no problem: the record's own value then prints.
export function recordChangeProblem(key: string, typed: string): string | null {
  const value = typed.trim();
  const type = recordFieldType(key);
  if (type === null) return "This value can't be changed here.";
  if (value === "") return null;
  if (value.length > RECORD_CHANGE_MAX_LENGTH) return "Values are at most " + RECORD_CHANGE_MAX_LENGTH + " characters.";
  if (type === "date" && !isoFromText(value)) return "Enter a date like 1 Dec 2026.";
  if (type === "yearEnd" && !isoFromText(value + " 2024")) return "Enter a day and a month like 31 Dec.";
  const code = typedCodeProblem(value);
  if (code) return code;
  return maskIdText(value) === value ? null : "This looks like a person's ID number. Pick people instead of typing them.";
}
