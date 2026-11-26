import type { Client } from "pg";
import { fxid, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/** A handful of audit rows that point at the seeded records. */
export async function seedAudit(client: Client): Promise<void> {
  const row = (n: number, userN: number, companyN: number | null, action: string, entityType: string, entityId: string, summary: string, at: string) => ({
    id: fxid("aud", n), tenantId: TENANT_ID, userId: fxid("user", userN), companyId: companyN === null ? null : fxid("co", companyN),
    action, entityType, entityId, changeSource: "MANUAL", changes: null, reason: null, summary, entityName: null,
    metadata: null, ipAddress: null, userAgent: null, requestId: null, sessionId: null, createdAt: at,
  });
  await insertRows(client, "audit_logs", [
    row(1, 1, 1, "CREATE", "company", fxid("co", 1), "Company created (fixture)", "2026-03-01 09:00:00"),
    row(2, 1, 2, "UPDATE", "company", fxid("co", 2), "Charge register updated (fixture)", "2026-04-02 10:00:00"),
    row(3, 1, 2, "UPLOAD", "document", fxid("doc", 2), "Share register uploaded (fixture)", "2026-05-03 11:00:00"),
    row(4, 2, 1, "CREATE", "esigning_envelope", fxid("env", 1), "Envelope sent for signature (fixture)", "2026-11-16 14:05:00"),
    row(5, 2, 1, "UPDATE", "esigning_envelope", fxid("env", 1), "Envelope completed (fixture)", "2026-11-18 16:20:00"),
    row(6, 3, 8, "UPDATE", "company", fxid("co", 8), "Status changed to struck off (fixture)", "2025-08-01 08:30:00"),
  ]);
}
