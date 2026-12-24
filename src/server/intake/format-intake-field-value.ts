import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatIntakeValue } from "./format-intake-value";
import { formatNewCompanyValue } from "./format-new-company-value";
import { isAgentWriteField } from "./is-agent-write-field";

// Agent fields that hold free text, names, UENs or codes and must show as typed ("ACME" must not become "Acme").
// The new company's entity type and status are enum words, so they are humanised like the rest.
const AS_TYPED_PREFIXES = ["vault.request.", "setting.", "delete.", "newCompany.", "service.", "envelope."];
const HUMANISED_KEYS = new Set(["newCompany.entityType", "newCompany.status"]);

// The text shown for one field. Agent write fields hold plain status words such as COMPLETED, which read as "Completed".
export function formatIntakeFieldValue(fieldKey: string, value: unknown): string {
  const asTyped = !HUMANISED_KEYS.has(fieldKey) && AS_TYPED_PREFIXES.some((prefix) => fieldKey.startsWith(prefix));
  if (isAgentWriteField(fieldKey) && !asTyped && typeof value === "string" && /^[A-Z]+(_[A-Z]+)*$/.test(value)) return humanizeEnum(value);
  return formatNewCompanyValue(fieldKey, value) ?? formatIntakeValue(value);
}
