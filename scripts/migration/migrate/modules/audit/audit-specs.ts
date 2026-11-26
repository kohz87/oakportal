import { SOURCE_CRM } from "../../source-map/source-crm";
import type { TableSpec } from "../../engine/types";
import { scrubSensitiveJson } from "../../transform/scrub-sensitive-json";

// The audit trail and the communication log. The audit rows keep the actor and the change; no personal data is added, and the changes are scrubbed of ID numbers (S6).
export const AUDIT_SPECS: TableSpec[] = [
  {
    target: "AuditLog",
    source: "AuditLog",
    map: SOURCE_CRM,
    scope: "tenant",
    rules: [
      { to: "at", from: "createdAt" },
      { to: "actorType", transform: (_v, row) => (row.userId ? "PERSON" : "SYSTEM") },
      { to: "actorId", from: "userId" },
      { to: "actorName", transform: () => "Imported from Oakcloud" },
      { to: "channel", transform: (_v, row) => (row.userId ? "PORTAL" : "SYSTEM") },
      { to: "resource", from: "entityType", transform: (v) => String(v ?? "unknown") },
      { to: "resourceId", from: "entityId" },
      { to: "summary", transform: (_v, row) => String(row.reason ?? row.entityName ?? row.action ?? "Change") },
      { to: "before", transform: () => null },
      { to: "after", from: "changes", transform: (v) => scrubSensitiveJson(v) },
      { to: "ip", from: "ipAddress" },
    ],
    drop: ["changes"],
  },
  { target: "Communication", source: "Communication", map: SOURCE_CRM, scope: "tenant" },
];
