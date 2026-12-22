import { NAME_CHECK_NAME_MIN_LENGTH } from "@/lib/forms/name-check/name-check-types";
import { normalizeCompanyName } from "./normalize-company-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

export interface PendingNameCheck {
  key: string;
  /** The name as the check will search it (normalised). */
  name: string;
}

// The company name questions of the page that are shown, filled in, and set to check (not advisory). Read-only, hidden, blank and
// one-letter names are left out. Only the questions in onlyKeys count when it is not null.
export function pendingNameChecks(input: {
  fields: readonly PublicFormField[];
  hidden: ReadonlySet<string>;
  answers: Readonly<Record<string, unknown>>;
  onlyKeys: readonly string[] | null;
}): PendingNameCheck[] {
  const out: PendingNameCheck[] = [];
  for (const field of input.fields) {
    if (field.type !== "COMPANY_NAME_CHECK") continue;
    if (input.onlyKeys && !input.onlyKeys.includes(field.key)) continue;
    if (field.validation?.nameCheckMode === "advisory") continue;
    if (field.isReadOnly || input.hidden.has(field.key)) continue;
    const raw = input.answers[field.key];
    const name = normalizeCompanyName(typeof raw === "string" ? raw : "");
    if (name.length < NAME_CHECK_NAME_MIN_LENGTH) continue;
    out.push({ key: field.key, name });
  }
  return out;
}
