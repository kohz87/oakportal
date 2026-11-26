import type { Client } from "pg";
import { fxid, NOW } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/**
 * Made-up rows for the Phase 7 review fixes: a note tab with no company and no contact (S5, an "all"-scope row with no
 * parent in the tenant), a note tab that does belong to a company, audit changes and an extraction that carry made-up
 * NRIC numbers (S6), and one contact soft-deleted in the source (S3).
 */
export async function seedReviewCases(client: Client): Promise<void> {
  await insertRows(client, "note_tabs", [
    { id: fxid("nt", 1), title: "General", content: "Filing reminder (made-up note)", order: 0, companyId: fxid("co", 1), contactId: null, createdAt: NOW, updatedAt: NOW },
    { id: fxid("nt", 2), title: "Orphan", content: "Left behind with no parent (made-up note)", order: 0, companyId: null, contactId: null, createdAt: NOW, updatedAt: NOW },
  ]);
  await client.query('UPDATE audit_logs SET changes = $1::jsonb WHERE id = $2', [
    JSON.stringify({ identificationNumber: { old: null, new: "S8812345D" }, note: "ID S8812345D added for Mei Ling Tan (made-up)", status: "ACTIVE" }),
    fxid("aud", 3),
  ]);
  await client.query('UPDATE contacts SET "deletedAt" = $1 WHERE id = $2', ["2025-02-10 12:00:00", fxid("ct", 9)]);
}
