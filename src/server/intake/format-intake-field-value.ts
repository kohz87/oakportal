import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatIntakeValue } from "./format-intake-value";
import { isAgentWriteField } from "./is-agent-write-field";

// The text shown for one field. Agent write fields hold plain status words such as COMPLETED, which read as "Completed".
export function formatIntakeFieldValue(fieldKey: string, value: unknown): string {
  if (isAgentWriteField(fieldKey) && !fieldKey.startsWith("vault.request.") && !fieldKey.startsWith("setting.") && !fieldKey.startsWith("delete.") && typeof value === "string" && /^[A-Z]+(_[A-Z]+)*$/.test(value)) return humanizeEnum(value);
  return formatIntakeValue(value);
}
