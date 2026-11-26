import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";

interface ServiceSeed {
  n: number;
  company: number;
  variant: number;
  family: string;
  name: string;
  cadence: "ANNUALLY" | "QUARTERLY";
  fee: string;
  billingFrequency: "ANNUALLY" | "QUARTERLY";
  timing: "PREPAID" | "POSTPAID";
  trigger: string | null;
}

export const CLIENT_SERVICES: ServiceSeed[] = [
  { n: 1, company: 1, variant: 1, family: "Corporate secretarial", name: "Annual return filing", cadence: "ANNUALLY", fee: "350.00", billingFrequency: "ANNUALLY", timing: "PREPAID", trigger: null },
  { n: 2, company: 2, variant: 2, family: "Corporate tax", name: "Form C filing", cadence: "ANNUALLY", fee: "600.00", billingFrequency: "ANNUALLY", timing: "PREPAID", trigger: null },
  { n: 3, company: 2, variant: 3, family: "Corporate tax", name: "GST return (quarterly)", cadence: "QUARTERLY", fee: "120.00", billingFrequency: "QUARTERLY", timing: "POSTPAID", trigger: "FILED" },
  { n: 4, company: 3, variant: 1, family: "Corporate secretarial", name: "Annual return filing", cadence: "ANNUALLY", fee: "350.00", billingFrequency: "ANNUALLY", timing: "PREPAID", trigger: null },
  { n: 5, company: 4, variant: 1, family: "Corporate secretarial", name: "Annual return filing", cadence: "ANNUALLY", fee: "350.00", billingFrequency: "ANNUALLY", timing: "PREPAID", trigger: null },
  { n: 6, company: 5, variant: 2, family: "Corporate tax", name: "Form C filing", cadence: "ANNUALLY", fee: "600.00", billingFrequency: "ANNUALLY", timing: "PREPAID", trigger: null },
];

/** Client services (one per company and variant) and one fee line each. */
export async function seedClientServices(client: Client): Promise<void> {
  await insertRows(client, "client_services", CLIENT_SERVICES.map((s) => ({
    id: fxid("cs", s.n), tenant_id: TENANT_ID, company_id: fxid("co", s.company), source: "MANUAL",
    agreement_id: null, agreement_item_id: null, service_variant_id: fxid("var", s.variant),
    family_name: s.family, service_name: s.name, status: "ACTIVE", service_cadence: s.cadence,
    custom_cadence_label: null, start_date: "2026-01-01", end_date: null, field_values: {},
    billing_disposition: "CONFIGURED", billing_not_required_reason: null,
    engagement_start_year_of_assessment: 2026, created_at: NOW, updated_at: NOW, deleted_at: null, deleted_reason: null,
  })));

  const feeLines: Row[] = CLIENT_SERVICES.map((s) => ({
    id: fxid("fl", s.n), tenant_id: TENANT_ID, client_service_id: fxid("cs", s.n),
    source_agreement_fee_line_id: null, description: `${s.name} fee`, amount: s.fee, currency: "SGD",
    billing_frequency: s.billingFrequency, custom_frequency_label: null, billing_start_date: "2026-01-01",
    schedule_config: null, billing_timing: s.timing, postpaid_trigger: s.trigger, tiered_pricing: null,
    is_active: true, deleted_at: null, deleted_reason: null, display_order: 1, created_at: NOW, updated_at: NOW,
  }));
  await insertRows(client, "client_service_fee_lines", feeLines);
}
