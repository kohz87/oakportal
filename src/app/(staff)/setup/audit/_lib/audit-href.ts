import type { AuditPageFilter } from "@/server/audit-log/schemas";

export interface AuditHrefPatch {
  page?: number | null;
  channel?: string | null;
  resource?: string | null;
  action?: string | null;
  actor?: string | null;
  from?: string | null;
  to?: string | null;
  entry?: string | null;
  sort?: string | null;
  dir?: string | null;
}

// A link to the audit page (or its export) that keeps the current filters. Patch values replace or, when null, drop a key.
export function auditHref(path: string, filter: AuditPageFilter, patch: AuditHrefPatch = {}): string {
  const values: Record<string, string | number | null | undefined> = {
    actor: filter.actor,
    resource: filter.resource,
    action: filter.action,
    channel: filter.channel,
    from: filter.from,
    to: filter.to,
    sort: filter.sort?.key,
    dir: filter.sort?.dir === "desc" ? "desc" : null,
    page: filter.page > 1 ? filter.page : null,
    ...patch,
  };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === "") continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text === "" ? path : path + "?" + text;
}
