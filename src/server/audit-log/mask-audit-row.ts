import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// The one place an audit row is made safe to show: ID numbers in the summary and in the before and after snapshots are masked
// (S••••567A). Imported rows keep what Oakcloud wrote; they are masked here, on the way out, never in storage.
export function maskAuditRow<T extends { summary: string }>(row: T): T {
  const out: Record<string, unknown> = { ...row, summary: maskIdText(row.summary) };
  if ("before" in out) out.before = maskIdJson(out.before);
  if ("after" in out) out.after = maskIdJson(out.after);
  return out as T;
}
