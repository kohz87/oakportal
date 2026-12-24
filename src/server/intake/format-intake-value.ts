import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDate } from "@/lib/time/format-date";
import { realDay } from "@/lib/time/real-day";
import { formatListEntry } from "./format-list-entry";
import { formatAddress } from "./format-address";
import { formatAgentWriteValue } from "./format-agent-write-value";

export const NOT_ON_FILE = "Not on file";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const ENUM_LIKE = /^[A-Z]+(_[A-Z]+)+$/;

// The text shown for a proposal value. Masked ID numbers show their mask, never the encrypted payload.
export function formatIntakeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return NOT_ON_FILE;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    const day = ISO_DAY.test(value) ? realDay(value) : null;
    if (day) return formatDate(day);
    if (ENUM_LIKE.test(value)) return humanizeEnum(value);
    return value;
  }
  if (Array.isArray(value)) return value.map(formatListEntry).join(", ") || NOT_ON_FILE;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.masked === "string") return record.masked;
    return formatAgentWriteValue(record) ?? (formatAddress(record) || NOT_ON_FILE);
  }
  return NOT_ON_FILE;
}
