import type { AuditClient } from "@/lib/audit/audit-client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { joinNames } from "@/lib/labels/join-names";
import type { StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";

// One audit entry for each company whose documents stand in another value for its record's: the company and the names of the fields, never a
// value. A company with no such change has none.
export async function writeRecordChangeAudits(tx: AuditClient, ctx: Ctx, input: { batchId: string; companies: readonly { id: string; name: string }[]; answers: Readonly<Record<string, Readonly<Record<string, StoredCompanyAnswer>>>> }): Promise<void> {
  for (const { id, name } of input.companies) {
    const fields = Object.keys(input.answers[id] ?? {}).filter((key) => recordFieldType(key) !== null);
    if (fields.length === 0) continue;
    await writeAudit(tx, ctx, {
      action: "GENERATION_RECORD_CHANGED",
      resource: "generation",
      resourceId: input.batchId,
      summary: "Changed " + joinNames(fields.map(ruleFieldLabel).sort()) + " of " + name + " for these documents only",
    });
  }
}
