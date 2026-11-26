import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/** Service families, variants with fee templates, a calendar, and two deadline rules with published versions. */
export async function seedServiceCatalog(client: Client): Promise<void> {
  await insertRows(client, "template_partials", [{
    id: fxid("tp", 1), tenant_id: TENANT_ID, name: "standard-sow", display_name: "Standard scope of work",
    header: null, description: "Made-up standard scope clauses", content: "Scope: the firm will prepare and file the listed returns.",
    placeholders: [], category: "AGREEMENT", version: 1, created_by_id: fxid("user", 2), created_at: NOW, updated_at: NOW,
  }]);

  await insertRows(client, "service_families", [
    { id: fxid("fam", 1), tenant_id: TENANT_ID, code: "CS", name: "Corporate secretarial", description: "Annual compliance (fixture)", display_color: "#2F6F5E", display_order: 1, is_active: true, created_at: NOW, updated_at: NOW },
    { id: fxid("fam", 2), tenant_id: TENANT_ID, code: "TAX", name: "Corporate tax", description: "Tax filings (fixture)", display_color: "#8A4B2A", display_order: 2, is_active: true, created_at: NOW, updated_at: NOW },
  ]);

  const variant = (n: number, family: number, code: string, name: string, cadence: string): Record<string, unknown> => ({
    id: fxid("var", n), tenant_id: TENANT_ID, family_id: fxid("fam", family), sow_partial_id: fxid("tp", 1),
    code, name, description: null, service_cadence: cadence, custom_cadence_label: null, display_order: n,
    monitoring_profiles: [], version: 1, is_active: true, created_at: NOW, updated_at: NOW,
  });
  await insertRows(client, "service_variants", [
    variant(1, 1, "CS-AR", "Annual return filing", "ANNUALLY"),
    variant(2, 2, "TX-FORMC", "Form C filing", "ANNUALLY"),
    variant(3, 2, "TX-GST", "GST return (quarterly)", "QUARTERLY"),
  ]);

  await insertRows(client, "service_variant_fee_templates", [
    { id: fxid("vft", 1), tenant_id: TENANT_ID, variant_id: fxid("var", 1), description: "Annual return filing fee", default_amount: "350.00", currency: "SGD", billing_frequency: "ANNUALLY", custom_frequency_label: null, billing_timing: "PREPAID", postpaid_trigger: null, tiered_pricing: null, display_order: 1, created_at: NOW, updated_at: NOW },
    { id: fxid("vft", 2), tenant_id: TENANT_ID, variant_id: fxid("var", 2), description: "Form C filing fee", default_amount: "600.00", currency: "SGD", billing_frequency: "ANNUALLY", custom_frequency_label: null, billing_timing: "PREPAID", postpaid_trigger: null, tiered_pricing: null, display_order: 1, created_at: NOW, updated_at: NOW },
    { id: fxid("vft", 3), tenant_id: TENANT_ID, variant_id: fxid("var", 3), description: "GST return fee", default_amount: "120.00", currency: "SGD", billing_frequency: "QUARTERLY", custom_frequency_label: null, billing_timing: "POSTPAID", postpaid_trigger: "FILED", tiered_pricing: null, display_order: 1, created_at: NOW, updated_at: NOW },
  ]);

  await insertRows(client, "business_calendars", [{
    id: fxid("cal", 1), tenant_id: TENANT_ID, name: "Singapore working days 2026", jurisdiction_code: "SG",
    time_zone: "Asia/Singapore", weekend_days: [0, 6], revision: 1, is_active: true, created_at: NOW, updated_at: NOW,
  }]);

  // The rule and its version point at each other: insert the rule without a version, then update it.
  const rules = [
    { n: 1, code: "ANNUAL_RETURN", name: "Annual return filing" },
    { n: 2, code: "FORM_C", name: "Form C filing" },
    { n: 3, code: "GST_F5", name: "GST F5 return" },
  ];
  await insertRows(client, "deadline_rules", rules.map((r) => ({
    id: fxid("rule", r.n), tenant_id: TENANT_ID, code: r.code, name: r.name, description: "Made-up fixture rule",
    is_active: true, current_version_id: null, created_by_id: fxid("user", 2), updated_by_id: fxid("user", 2),
    created_at: NOW, updated_at: NOW,
  })));
  await insertRows(client, "deadline_rule_versions", rules.map((r) => ({
    id: fxid("rv", r.n), tenant_id: TENANT_ID, rule_id: fxid("rule", r.n), version: 1, state: "PUBLISHED",
    schema_version: 1, recurrence: {}, applicability: {}, config_hash: `fx-hash-${r.code.toLowerCase()}`,
    draft_revision: 1, published_at: NOW, published_by_id: fxid("user", 2), created_by_id: fxid("user", 2),
    created_at: NOW, updated_at: NOW,
  })));
  for (const r of rules) {
    await client.query(
      'UPDATE "deadline_rules" SET "current_version_id" = $1 WHERE id = $2',
      [fxid("rv", r.n), fxid("rule", r.n)],
    );
  }
}
