import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";
import { CLIENT_SERVICES } from "./seed-client-services";

/** Service cycles and deadline occurrences. Two are completed with notes; the rest are open. */
export async function seedDeadlines(client: Client): Promise<void> {
  const cycles: Row[] = CLIENT_SERVICES.map((s) => {
    const quarterly = s.cadence === "QUARTERLY";
    const rule = s.variant;
    return {
      id: fxid("cyc", s.n), tenant_id: TENANT_ID, company_id: fxid("co", s.company),
      ownership_scope: "SERVICE", client_service_id: fxid("cs", s.n), obligation_code: null, obligation_period_key: null,
      rule_id: fxid("rule", rule), rule_version_id: fxid("rv", rule), business_calendar_id: fxid("cal", 1),
      business_calendar_revision: 1, period_key: quarterly ? "2026-Q3" : "2026",
      period_start: quarterly ? "2026-07-01" : "2026-01-01", period_end: quarterly ? "2026-09-30" : "2026-12-31",
      generation_key: `fx-gen-cs${s.n}`, origin: "RULE", recurrence_anchor: {}, source_snapshot: {},
      evaluation_hash: `fx-eval-${s.n}`, created_by_id: fxid("user", 2), created_at: NOW, updated_at: NOW,
    };
  });
  await insertRows(client, "service_cycles", cycles);

  const occurrence = (n: number, due: string, status: string, completed: { at: string; by: number; notes: string } | null): Row => {
    const s = CLIENT_SERVICES[n - 1];
    const quarterly = s.cadence === "QUARTERLY";
    return {
      id: fxid("dl", n), tenant_id: TENANT_ID, company_id: fxid("co", s.company), ownership_scope: "SERVICE",
      client_service_id: fxid("cs", n), obligation_code: s.name.toUpperCase().replace(/[^A-Z]+/g, "_"),
      obligation_period_key: quarterly ? "2026-Q3" : "2026", financial_period_start: quarterly ? "2026-07-01" : "2026-01-01",
      financial_period_end: quarterly ? "2026-09-30" : "2026-12-31", year_of_assessment: 2026,
      period_provisional: false, filing_responsibility: null, responsibility_source: null,
      delivery_client_service_id: null, filing_provider_name: null, responsibility_confirmed_at: null,
      responsibility_confirmed_by_id: null, monitoring_owner_id: null, coverage_timing: null,
      filing_status_unconfirmed: false, cycle_id: fxid("cyc", n), rule_version_id: fxid("rv", s.variant),
      milestone_key: "FILING", schedule_entry_key: "", deadline_type: "STATUTORY",
      calculated_due_date: due, operative_due_date: due, date_overridden: false, date_override: null,
      date_override_reason: null, date_overridden_by_id: null, date_overridden_at: null, status,
      completed_at: completed?.at ?? null, completed_by_id: completed ? fxid("user", completed.by) : null,
      waived_at: null, waived_by_id: null, waiver_reason: null, cancelled_at: null, cancelled_by_id: null,
      cancellation_reason: null, notes: completed?.notes ?? null, origin: "RULE", created_at: NOW, updated_at: NOW,
    };
  };
  await insertRows(client, "deadline_occurrences", [
    occurrence(1, "2026-11-30", "COMPLETED", { at: "2026-11-14 11:30:00", by: 2, notes: "Filed on BizFile on 14 Nov. Acknowledgement saved with the company profile." }),
    occurrence(2, "2026-12-31", "OPEN", null),
    occurrence(3, "2026-10-31", "COMPLETED", { at: "2026-10-20 16:05:00", by: 2, notes: "GST F5 filed through myTax Portal. Client confirmed the figures by email." }),
    occurrence(4, "2026-11-30", "OPEN", null),
    occurrence(5, "2026-12-15", "OPEN", null),
    occurrence(6, "2026-12-31", "OPEN", null),
  ]);
}
