import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/**
 * Comments (the reply's id sorts before its parent), a draft, and one generation batch with a finished item and
 * an item that was still generating.
 */
export async function seedGenerationExtras(client: Client): Promise<void> {
  const base = { user_id: null, guest_name: null, guest_email: null, selection_start: null, selection_end: null, selected_text: null, resolved_by_id: null, resolved_at: null, hidden_at: null, hidden_by_id: null, hidden_reason: null, ip_address: null, created_at: NOW, updated_at: NOW, deleted_at: null };
  await insertRows(client, "document_comments", [
    { ...base, id: fxid("dcm", 2), document_id: fxid("gd", 2), user_id: fxid("user", 3), content: "Please confirm the fee in clause 3 (made-up comment).", parent_id: null, status: "OPEN" },
    { ...base, id: fxid("dcm", 1), document_id: fxid("gd", 2), guest_name: "Mei Ling Tan", guest_email: "mei.ling.tan@fixture.example", content: "Confirmed, thank you (made-up reply).", parent_id: fxid("dcm", 2), status: "RESOLVED", resolved_by_id: fxid("user", 2), resolved_at: NOW },
  ]);
  await insertRows(client, "document_drafts", [{
    id: fxid("dd", 1), document_id: fxid("gd", 1), user_id: fxid("user", 2), content: "RESOLVED that the company allot 5,000 shares. (Made-up earlier draft.)",
    content_json: null, metadata: {}, created_at: NOW,
  }]);

  const batch = fxid("dgb", 1);
  await insertRows(client, "document_generation_batches", [{
    id: batch, tenant_id: TENANT_ID, primary_company_id: fxid("co", 3), created_by_id: fxid("user", 2), active_item_id: null,
    current_stage: 1, revision: 2, status: "PARTIAL", master_field_values: { companyName: "Tanjong Reef Trading Pte. Ltd." },
    task_context: null, created_at: NOW, updated_at: NOW, deleted_at: null,
  }]);
  const item = { tenant_id: TENANT_ID, batch_id: batch, template_id: fxid("dt", 1), template_version: 1, configuration: {}, preview_content: null, edited_content: null, edited_content_json: null, preview_fingerprint: null, reviewed_fingerprint: null, validation_diagnostics: null, last_error: null, created_at: NOW, updated_at: NOW };
  await insertRows(client, "document_generation_batch_items", [
    { ...item, id: fxid("dgi", 1), generated_document_id: fxid("gd", 2), display_order: 1, status: "GENERATED", generation_attempt_id: null, generation_claimed_at: null },
    { ...item, id: fxid("dgi", 2), generated_document_id: fxid("gd", 1), display_order: 2, status: "GENERATING", generation_attempt_id: "fx-attempt-0001", generation_claimed_at: NOW },
  ]);
  await client.query("UPDATE document_generation_batches SET active_item_id = $1 WHERE id = $2", [fxid("dgi", 2), batch]);
}
