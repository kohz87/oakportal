import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/** One made-up template and two generated documents (one draft, one finalised). */
export async function seedGeneratedDocuments(client: Client): Promise<void> {
  await insertRows(client, "document_templates", [{
    id: fxid("dt", 1), tenant_id: TENANT_ID, name: "Board resolution: allotment of shares (fixture)",
    description: "Made-up template for testing", category: "RESOLUTION", composition_type: "STANDARD",
    content: "RESOLVED that {{company.name}} allot shares as set out below.", content_json: null,
    placeholders: [], sharepoint_relative_folder_path: null, resolution_preset: null, is_active: true,
    version: 1, created_by_id: fxid("user", 2), created_at: NOW, updated_at: NOW, deleted_at: null,
  }]);

  await insertRows(client, "generated_documents", [
    {
      id: fxid("gd", 1), tenant_id: TENANT_ID, template_id: fxid("dt", 1), template_version: 1, revision: 0,
      sharepoint_relative_folder_path_snapshot: null, company_id: fxid("co", 3), title: "Board resolution: allotment (draft, fixture)",
      content: "RESOLVED that Tanjong Reef Trading Pte. Ltd. allot 10,000 ordinary shares. (Made-up sample.)",
      content_json: null, status: "DRAFT", finalized_at: null, finalized_by_id: null, unfinalized_at: null,
      signed_at: null, use_letterhead: true, placeholder_data: {}, metadata: {}, created_by_id: fxid("user", 2),
      created_at: NOW, updated_at: NOW, deleted_at: null,
    },
    {
      id: fxid("gd", 2), tenant_id: TENANT_ID, template_id: null, template_version: null, revision: 1,
      sharepoint_relative_folder_path_snapshot: null, company_id: fxid("co", 1),
      title: "Engagement letter: annual secretarial services (fixture)",
      content: "Dear Mei Ling, this letter confirms the annual secretarial services for Kopi Lane Holdings. (Made-up sample.)",
      content_json: null, status: "FINALIZED", finalized_at: "2026-11-16 14:00:00", finalized_by_id: fxid("user", 2),
      unfinalized_at: null, signed_at: "2026-11-18 16:20:00", use_letterhead: true, placeholder_data: {}, metadata: {},
      created_by_id: fxid("user", 2), created_at: NOW, updated_at: NOW, deleted_at: null,
    },
  ]);
}
