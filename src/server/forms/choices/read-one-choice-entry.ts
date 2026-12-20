import { readChoiceAnswer } from "./read-choice-answer";
import type { ChoiceAnswerEntry } from "./choice-answer-types";

// Reads one stored pick: a plain value, or an object with the value, the Other text and the nested picks.
export function readOneChoiceEntry(raw: unknown): ChoiceAnswerEntry | null {
  if (typeof raw === "string") {
    const value = raw.trim();
    return value === "" ? null : { value, detailText: "", children: [] };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const value = typeof record.value === "string" ? record.value.trim() : "";
  if (value === "") return null;
  const detailText = typeof record.detailText === "string" ? record.detailText : "";
  return { value, detailText, children: readChoiceAnswer(record.children) };
}
