import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { RuleField } from "../rules/prune-hidden-answers";

// The answers an option inside entry n of a repeating section is judged on: only the section that holds the choice is cut down to
// entry n's own answer (a list holds one value per person); every other question, in other sections too, stays as it is, as the
// server reads it. Without an entry or a section for the choice the answers are returned as they are.
export function entryOptionAnswers(fields: readonly RuleField[], answers: Record<string, unknown>, question: string | null, entry: number | null): Record<string, unknown> {
  if (entry === null || question === null) return answers;
  const scoped: Record<string, unknown> = { ...answers };
  const section = readRepeatSections(fields).find((candidate) => candidate.fields.some((member) => member.key === question));
  if (!section) return answers;
  for (const member of section.fields) {
    if (Object.hasOwn(answers, member.key)) scoped[member.key] = readEntryValue(member.type, answers[member.key], entry);
  }
  return scoped;
}
