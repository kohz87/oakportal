import { findIdNumberMatch } from "@/server/forms/find-id-number-match";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";

// A response to a form with a question mapped to the contact's ID number gets the keyed hash a submit here would store (DECISIONS 22),
// so an imported response can be matched the same way. Oakcloud keeps the answer as typed, and has no such mapping of its own, so this
// writes nothing unless the copied question options carry one.
export async function shapeFormSubmissionRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const fields = await ctx.source.readTable({
    table: "form_fields",
    columns: ["form_id", "field_key", "options"],
    tenant: { column: "tenant_id", tenantId: ctx.sourceTenantId, orNull: false },
  });
  const byForm = new Map<string, { key: string; options: unknown }[]>();
  for (const field of fields) {
    const formId = String(field.form_id);
    byForm.set(formId, [...(byForm.get(formId) ?? []), { key: String(field.field_key), options: field.options }]);
  }
  return rows.map((row) => {
    const match = findIdNumberMatch(byForm.get(String(row.formId)) ?? [], asJsonRecord(row.answers));
    return match ? { ...row, metadata: { ...asJsonRecord(row.metadata), idNumberMatch: match } } : row;
  });
}
