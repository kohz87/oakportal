import { pad2 } from "@/lib/time/pad-2";
import { singaporeParts } from "@/lib/time/singapore-parts";

// "2026-04-01" for a date shown in Singapore time, for <input type="date">. Empty when missing.
export function toDateInputValue(value: Date | null | undefined): string {
  if (!value) return "";
  const parts = singaporeParts(value);
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}
