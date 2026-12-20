import { readOptionsColumn } from "@/server/forms/read-options-column";

// The key of the question mapped to "Company name", the one rule givenCompanyName also uses. Null when the form has no such question.
export function companyAnswerKey(fields: readonly { key: string; options: unknown }[]): string | null {
  return fields.find((field) => readOptionsColumn(field.options).mapTo === "company.name")?.key ?? null;
}
