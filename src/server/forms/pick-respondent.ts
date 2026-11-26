import type { MappingTarget } from "./mapping-targets";

// The name of the respondent from the answers mapped to a name (or the company), and the email found from the questions.
export function pickRespondent(
  values: ReadonlyMap<MappingTarget, string>,
  email: string | null,
): { name: string | null; email: string | null } {
  return { name: values.get("contact.fullName") ?? values.get("company.name") ?? null, email };
}
