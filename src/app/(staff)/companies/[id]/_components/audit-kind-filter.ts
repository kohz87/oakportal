import { AUDIT_KINDS, type AuditKind } from "@/server/audit-history/audit-kind-rules";

// Reads ?kind= and returns a known kind, or "all" for anything else.
export function parseAuditKindFilter(raw: string | undefined): AuditKind | "all" {
  if (raw && (AUDIT_KINDS as readonly string[]).includes(raw)) return raw as AuditKind;
  return "all";
}
