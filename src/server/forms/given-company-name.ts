import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { readOptionsColumn } from "@/server/forms/read-options-column";

// The company name a respondent typed, for a response that is not linked to a company yet: the answer to the question
// mapped to "Company name". Null when the form has no such question or it was left blank.
export function givenCompanyName(fields: readonly { key: string; options: unknown }[], answers: unknown): string | null {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return null;
  const field = fields.find((candidate) => readOptionsColumn(candidate.options).mapTo === "company.name");
  if (!field) return null;
  const value = (answers as Record<string, unknown>)[field.key];
  const text = typeof value === "string" ? value.trim() : "";
  // A company-name box is not an ID box, but whatever was typed there is masked if it looks like an ID number.
  return text === "" ? null : maskIdText(text.slice(0, 200));
}
