import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/** Processing records for the three vault documents, with a tag, a link, a duplicate decision, state events and extractions. */
export async function seedVaultExtras(client: Client): Promise<void> {
  await insertRows(client, "processing_documents", [1, 2, 3].map((n) => ({
    id: fxid("pd", n), document_id: fxid("doc", n), tenant_id: TENANT_ID, file_hash: "fixture-hash-" + n, version: 1, created_at: NOW, updated_at: NOW,
  })));
  await insertRows(client, "document_tags", [{
    id: fxid("dtag", 1), tenant_id: TENANT_ID, company_id: null, name: "Needs review (fixture)", color: "AMBER", created_by_id: fxid("user", 1), created_at: NOW, updated_at: NOW,
  }]);
  await insertRows(client, "processing_document_tags", [{
    id: fxid("pdt", 1), processing_document_id: fxid("pd", 1), tag_id: fxid("dtag", 1), added_at: NOW, added_by_id: fxid("user", 1),
  }]);
  await insertRows(client, "document_links", [{
    id: fxid("dl", 1), source_document_id: fxid("pd", 1), target_document_id: fxid("pd", 2), link_type: "RELATED", notes: "Made-up link",
    linked_by_id: fxid("user", 1), linked_at: NOW, created_at: NOW, updated_at: NOW,
  }]);
  await insertRows(client, "duplicate_decisions", [{
    id: fxid("dd", 11), processing_document_id: fxid("pd", 2), suspected_of_id: fxid("pd", 1), decision: "REJECT_DUPLICATE", reason: "Different company (made-up)",
    decided_by_id: fxid("user", 2), decided_at: NOW,
  }]);
  await insertRows(client, "document_state_events", [
    { id: fxid("dse", 1), processing_document_id: fxid("pd", 1), tenant_id: TENANT_ID, company_id: fxid("co", 1), event_type: "STATE_CHANGED", from_state: "UPLOADED", to_state: "EXTRACTION_DONE", reason: null, metadata: {}, actor_user_id: fxid("user", 1), actor_service_id: null, created_at: NOW },
    { id: fxid("dse", 2), processing_document_id: fxid("pd", 2), tenant_id: TENANT_ID, company_id: fxid("co", 2), event_type: "UPLOADED", from_state: null, to_state: "UPLOADED", reason: null, metadata: {}, actor_user_id: null, actor_service_id: "fixture-service", created_at: NOW },
  ]);
  // Two attempts on document 1: only the newer one is carried.
  const ex = { extraction_type: "FIELDS", provider: "openrouter", model: "fixture/model-small", prompt_version: "v1", extraction_schema_version: "1", confidence_json: {} };
  await insertRows(client, "document_extractions", [
    { ...ex, id: fxid("dex", 1), processing_document_id: fxid("pd", 1), raw_json: { companyName: "Kopi Lane Holdings Pte. Ltd.", attempt: 1 }, overall_confidence: 0.61, created_at: "2026-11-19 08:00:00" },
    { ...ex, id: fxid("dex", 2), processing_document_id: fxid("pd", 1), raw_json: { companyName: "Kopi Lane Holdings Pte. Ltd.", attempt: 2 }, overall_confidence: 0.93, created_at: "2026-11-19 09:00:00" },
    { ...ex, id: fxid("dex", 3), processing_document_id: fxid("pd", 2), raw_json: { companyName: "Harbourline Logistics Pte. Ltd.", holder: { identificationNumber: "S8812345D", line: "NRIC S8812345D (made-up)" } }, overall_confidence: 0.88, created_at: "2026-11-19 09:30:00" },
  ]);
}
