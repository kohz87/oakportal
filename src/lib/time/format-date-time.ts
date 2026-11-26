import { formatDate } from "./format-date";
import { pad2 } from "./pad-2";
import { singaporeParts } from "./singapore-parts";

// "25 Nov 2026, 11:24" (24-hour clock)
export function formatDateTime(d: Date): string {
  const p = singaporeParts(d);
  return `${formatDate(d)}, ${pad2(p.hour)}:${pad2(p.minute)}`;
}
