import type { MappingTarget } from "./mapping-targets";

// The name of the respondent: the one from the chosen name questions, else the answer mapped to a name (or the company); and the
// email found from the questions.
export function pickRespondent(
  values: ReadonlyMap<MappingTarget, string>,
  email: string | null,
  chosen: string | null = null,
): { name: string | null; email: string | null } {
  return { name: chosen ?? values.get("contact.fullName") ?? values.get("company.name") ?? null, email };
}
