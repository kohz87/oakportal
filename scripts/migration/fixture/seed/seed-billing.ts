import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";
import { CLIENT_SERVICES } from "./seed-client-services";

/** One billing occurrence per fee line: billed, open, waived. Made-up invoice references. */
export async function seedBilling(client: Client): Promise<void> {
  const rows: Row[] = CLIENT_SERVICES.map((s) => {
    const quarterly = s.billingFrequency === "QUARTERLY";
    const period = quarterly ? "2026-Q3" : "2026";
    const due = quarterly ? "2026-10-31" : "2026-01-01";
    const base = { status: "OPEN", billedDate: null as string | null, billedBy: null as number | null, ref: null as string | null, waivedAt: null as string | null, waivedBy: null as number | null, waiverReason: null as string | null };
    if (s.n === 1 || s.n === 5) Object.assign(base, { status: "BILLED", billedDate: "2026-01-05", billedBy: 1, ref: `INV-FX-000${s.n}` });
    if (s.n === 4) Object.assign(base, { status: "WAIVED", waivedAt: NOW, waivedBy: 1, waiverReason: "First year offered at no charge (fixture)" });
    return {
      id: fxid("bo", s.n), tenant_id: TENANT_ID, company_id: fxid("co", s.company), client_service_id: fxid("cs", s.n),
      fee_line_id: fxid("fl", s.n), billing_period_key: period, schedule_entry_key: "", generation_key: `fx-bill-cs${s.n}`,
      calculated_expected_date: due, operative_expected_date: due, date_overridden: false, date_override_reason: null,
      date_overridden_at: null, date_overridden_by_id: null, base_amount: s.fee, base_currency: "SGD",
      operative_amount: s.fee, operative_currency: "SGD", quantity: null, value_overridden: false,
      value_override_reason: null, value_overridden_at: null, value_overridden_by_id: null, status: base.status,
      billed_date: base.billedDate, marked_billed_at: base.billedDate ? NOW : null,
      marked_billed_by_id: base.billedBy === null ? null : fxid("user", base.billedBy), external_reference: base.ref,
      notes: null, waived_at: base.waivedAt, waived_by_id: base.waivedBy === null ? null : fxid("user", base.waivedBy),
      waiver_reason: base.waiverReason, cancelled_at: null, cancelled_by_id: null, cancellation_reason: null,
      cancellation_reconciliation_request_id: null, created_at: NOW, updated_at: NOW,
    };
  });
  await insertRows(client, "billing_occurrences", rows);
}
