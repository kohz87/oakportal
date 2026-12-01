import { readSort } from "@/lib/sort/read-sort";
import { AUDIT_SORT_KEYS } from "@/server/audit-log/audit-sort-keys";
import { auditFilterSchema, type AuditPageFilter } from "@/server/audit-log/schemas";

// The audit filters from the URL. A repeated key takes its first value; a value that does not parse falls back to
// the defaults, so a stale link shows the full log instead of an error.
export function readAuditSearch(params: Record<string, string | string[] | undefined>): AuditPageFilter {
  const plain: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === "string") plain[key] = first;
  }
  const sort = readSort(params, AUDIT_SORT_KEYS.slice(0, 5));
  const parsed = auditFilterSchema.safeParse({ ...plain, sort });
  return parsed.success ? parsed.data : auditFilterSchema.parse({});
}
