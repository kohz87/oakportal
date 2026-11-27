import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { hashFixturePassword } from "../lib/hash-fixture-password";
import { addFixtureDocument } from "./add-fixture-document";
import { insertRows } from "../lib/insert-rows";

const OUTSIDE_USER = fxid("user", 90);

/**
 * Made-up rows that reproduce what went wrong in a real import (see docs/migration/MAPPING.md, "Rows the import keeps"):
 * a person of another workspace who uploaded, published and verified things here; a document whose earlier version sorts after it;
 * an agreement that client services point at (money rows a work row needs); NRIC-shaped text in a JSON column; and a document
 * whose category sits on its processing record's current revision.
 */
export async function seedRealImportCauses(client: Client): Promise<void> {
  await insertRows(client, "users", [{
    id: OUTSIDE_USER, email: "priya.nair@fixture.example", passwordHash: await hashFixturePassword(), firstName: "Priya", lastName: "Nair",
    isActive: true, mustChangePassword: false, tenantId: "fx_tenant_02", createdAt: NOW, updatedAt: NOW,
  }]);

  await addFixtureDocument(client, 90, {
    extractedData: { companyName: "Kopi Lane Holdings Pte. Ltd.", director: { identificationNumber: "S8812345D", line: "NRIC S8812345D (made-up)" } },
  });
  // The newer version (id 91) is read before the older one it points at (id 92).
  await addFixtureDocument(client, 92, { isLatest: false });
  await addFixtureDocument(client, 91, { version: 2, previousVersionId: fxid("doc", 92) });

  await insertRows(client, "processing_documents", [{
    id: fxid("pd", 90), document_id: fxid("doc", 90), tenant_id: TENANT_ID, file_hash: "fixture-hash-90", version: 1, created_at: NOW, updated_at: NOW,
  }]);
  await insertRows(client, "document_revisions", [{
    id: fxid("drev", 90), processing_document_id: fxid("pd", 90), revision_number: 1, revision_type: "EXTRACTION", status: "APPROVED",
    document_category: "CORPORATE_SECRETARIAL", document_sub_category: null, currency: "SGD", total_amount: "0.0000", created_by_id: fxid("user", 1), created_at: NOW,
  }]);
  await client.query("UPDATE processing_documents SET current_revision_id = $1 WHERE id = $2", [fxid("drev", 90), fxid("pd", 90)]);

  await insertRows(client, "deadline_rule_versions", [{
    id: fxid("rv", 90), tenant_id: TENANT_ID, rule_id: fxid("rule", 1), version: 2, state: "PUBLISHED", schema_version: 1, recurrence: {}, applicability: {},
    config_hash: "fx-hash-outside-user", draft_revision: 1, published_at: NOW, published_by_id: OUTSIDE_USER, created_by_id: OUTSIDE_USER, created_at: NOW, updated_at: NOW,
  }]);
  await insertRows(client, "document_generation_batches", [{
    id: fxid("dgb", 90), tenant_id: TENANT_ID, primary_company_id: fxid("co", 3), created_by_id: OUTSIDE_USER, active_item_id: null,
    current_stage: 1, revision: 1, status: "PARTIAL", master_field_values: {}, task_context: null, created_at: NOW, updated_at: NOW, deleted_at: null,
  }]);
  await insertRows(client, "company_sharepoint_folders", [{
    id: fxid("csf", 90), tenant_id: TENANT_ID, company_id: fxid("co", 2), connector_id: fxid("conn", 2), drive_id: "drive-fixture-1",
    folder_item_id: "folder-harbourline", folder_name: "Harbourline Logistics", folder_web_url: "https://fixture.sharepoint.example/Harbourline",
    last_verified_at: NOW, verified_by_id: OUTSIDE_USER, created_at: NOW, updated_at: NOW,
  }]);

  // An agreement that client service 1 was made from. Work runs before money, so the service has to wait for it.
  await insertRows(client, "template_partials", [{
    id: fxid("tp", 90), tenant_id: TENANT_ID, name: "sow_annual_return", content: "Scope of work: annual return filing (made-up).", created_by_id: fxid("user", 2), updated_at: NOW,
  }]);
  await insertRows(client, "service_agreements", [{
    id: fxid("sa", 1), tenant_id: TENANT_ID, generated_document_id: fxid("gd", 2), primary_company_id: fxid("co", 1),
    authorized_representative_snapshots: [], signer_contact_ids: [], agreement_date: "2026-01-01", updated_at: NOW,
  }]);
  await insertRows(client, "service_agreement_entities", [{
    id: fxid("sae", 1), tenant_id: TENANT_ID, agreement_id: fxid("sa", 1), company_id: fxid("co", 1), name_snapshot: "Kopi Lane Holdings Pte. Ltd.", uen_snapshot: "201912345K",
  }]);
  await insertRows(client, "service_agreement_items", [{
    id: fxid("sai", 1), tenant_id: TENANT_ID, agreement_id: fxid("sa", 1), service_variant_id: fxid("var", 1), variant_version: 1,
    family_name_snapshot: "Corporate secretarial", variant_name_snapshot: "Annual return filing", service_cadence: "ANNUALLY", sow_partial_id: fxid("tp", 90),
    partial_version: 1, partial_content_snapshot: "Scope of work (made-up).", partial_placeholders_snapshot: [], partial_dependency_snapshot: [], start_date: "2026-01-01", updated_at: NOW,
  }]);
  await insertRows(client, "service_agreement_fee_lines", [{
    id: fxid("saf", 1), tenant_id: TENANT_ID, item_id: fxid("sai", 1), agreement_entity_id: fxid("sae", 1), description: "Annual return filing fee", amount: "350.00",
    billing_frequency: "ANNUALLY", updated_at: NOW,
  }]);
  await client.query("UPDATE client_services SET agreement_id = $1, agreement_item_id = $2, source = 'AGREEMENT' WHERE id = $3", [fxid("sa", 1), fxid("sai", 1), fxid("cs", 1)]);
  await client.query("UPDATE client_service_fee_lines SET source_agreement_fee_line_id = $1, billing_timing = 'POSTPAID', postpaid_trigger = 'FILED' WHERE id = $2", [fxid("saf", 1), fxid("fl", 1)]);
}