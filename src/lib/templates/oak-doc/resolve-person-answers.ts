import { ownValue } from "@/lib/own-value";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { isoFromText } from "./iso-from-text";
import { formatPersonAnswer } from "./format-person-answer";
import { parsePersonAmount } from "./parse-person-amount";
import { personFieldLabel } from "./person-field-label";
import type { OakDocPersonAnswerIssue, OakDocPersonAnswers, OakDocPersonField } from "./person-field-types";
import { personSectionLabel } from "./person-section-label";

// The answers to the per-person questions as they will print, and what is wrong with them: a required (or totalled) answer missing, a
// number that is not one, or numbers that do not add up to the shared value they must total. A single person's blank answer takes that
// shared value, so a transfer between two people needs no extra typing. People are listed by key and name, section by section; a section
// with no people is skipped. shared holds the batch's typed values ("custom.<key>").
export function resolvePersonAnswers(input: {
  fields: Readonly<Record<string, readonly OakDocPersonField[]>>;
  people: Readonly<Record<string, readonly { key: string; name: string; corporate?: boolean }[]>>;
  answers: Readonly<OakDocPersonAnswers> | undefined;
  shared: Readonly<Record<string, string>>;
}): { answers: OakDocPersonAnswers; issues: OakDocPersonAnswerIssue[] } {
  const answers: OakDocPersonAnswers = {};
  const issues: OakDocPersonAnswerIssue[] = [];
  for (const [section, fields] of Object.entries(input.fields)) {
    const people = input.people[section] ?? [];
    if (fields.length === 0 || people.length === 0) continue;
    const sectionName = personSectionLabel(section);
    const target: Record<string, Record<string, string>> = {};
    for (const person of people) target[person.key] = {};
    answers[section] = target;
    for (const field of fields) {
      const totalText = field.totalOf ? (input.shared["custom." + field.totalOf] ?? "").trim() : "";
      const numeric = field.type === "number" || field.type === "currency";
      let sum = 0;
      let complete = true;
      // A question for companies only is never asked of a person, so their answer is dropped.
      const asked = field.corporateOnly ? people.filter((person) => person.corporate === true) : people;
      for (const person of asked) {
        let value = (ownValue(input.answers?.[section]?.[person.key], field.key) ?? "").trim();
        if (value === "" && asked.length === 1 && totalText !== "") value = totalText;
        if (value === "") {
          complete = false;
          if (field.required || field.totalOf) issues.push({ section, key: field.key, personKey: person.key, message: "Missing for " + person.name + " (" + sectionName + "): " + field.label + "." });
          continue;
        }
        (target[person.key] ??= {})[field.key] = value;
        const code = typedCodeProblem(value);
        if (code) {
          complete = false;
          issues.push({ section, key: field.key, personKey: person.key, message: field.label + " for " + person.name + " (" + sectionName + "): " + code });
          continue;
        }
        if (field.made && field.type === "date" && !isoFromText(value)) issues.push({ section, key: field.key, personKey: person.key, message: field.label + " for " + person.name + " (" + sectionName + ") must be a date like 1 Dec 2026." });
        if (!numeric) continue;
        const amount = parsePersonAmount(value);
        if (amount === null) {
          complete = false;
          issues.push({ section, key: field.key, personKey: person.key, message: field.label + " for " + person.name + " (" + sectionName + ") must be a number." });
          continue;
        }
        sum += amount;
      }
      const total = field.totalOf ? parsePersonAmount(totalText) : null;
      if (numeric && complete && total !== null && Math.round(sum * 100) !== Math.round(total * 100)) {
        issues.push({
          section,
          key: field.key,
          message: field.label + " for " + sectionName + " adds up to " + formatPersonAnswer(String(sum), field.type).text + ", but " + personFieldLabel(field.totalOf ?? "").toLowerCase() + " is " + formatPersonAnswer(totalText, field.type).text + ".",
        });
      }
    }
  }
  return { answers, issues };
}
