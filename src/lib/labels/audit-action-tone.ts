import type { PillTone } from "@/components/ui";
import type { AuditKind } from "@/server/audit-history/audit-kind-rules";

// Pill colour for an audit action: sent and submitted violet (as in the mockup), ID views amber, merges violet, additions green, removals red, other record
// changes blue. With an audit kind, agent entries are violet, signing green (a voided envelope grey, as on the Signing tab) and documents grey. Without a kind,
// an action that matches none of the rules is grey.
export function auditActionTone(action: string, kind?: AuditKind): PillTone {
  if (kind === "agent") return "violet";
  if (/SENT|SUBMITTED/.test(action)) return "violet";
  if (kind === "sign" && /VOIDED/.test(action)) return "grey";
  if (kind === "sign") return "green";
  if (kind === "docs") return "grey";
  if (action === "VIEW") return "amber";
  if (/MERGED|DUPLICATE_DECISION/.test(action)) return "violet";
  if (/DELETED|REMOVED|ENDED|VOIDED/.test(action)) return "red";
  if (/CREATED|ADDED|RESTORED/.test(action)) return "green";
  if (/UPDATED|LINKED|UNLINKED|CHANGED|SET|SAVED/.test(action)) return "blue";
  return kind ? "blue" : "grey";
}
