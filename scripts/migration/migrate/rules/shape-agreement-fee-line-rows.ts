import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";

// Oakcloud's agreement fee lines carry no billing timing; the client service fee line made from each one does. Each agreement fee
// line takes the timing, trigger and tiered pricing of the first client service fee line that came from it (by id). One with
// none keeps Oakportal's defaults (prepaid).
export async function shapeAgreementFeeLineRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const lines = await ctx.source.readTable({
    table: "client_service_fee_lines",
    columns: ["id", "source_agreement_fee_line_id", "billing_timing", "postpaid_trigger", "tiered_pricing"],
    tenant: { column: "tenant_id", tenantId: ctx.sourceTenantId, orNull: false },
    notNull: ["source_agreement_fee_line_id"],
    orderBy: ["id"],
  });
  const first = new Map<string, Record<string, unknown>>();
  for (const line of lines) if (!first.has(String(line.source_agreement_fee_line_id))) first.set(String(line.source_agreement_fee_line_id), line);
  return rows.map((row) => {
    const line = first.get(String(row.id));
    return line === undefined ? row : { ...row, billingTiming: line.billing_timing, postpaidTrigger: line.postpaid_trigger, tieredPricing: line.tiered_pricing };
  });
}
