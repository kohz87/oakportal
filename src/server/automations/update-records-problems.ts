import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ACTION_LABEL } from "./automation-labels";
import { updateRecordsConfigSchema } from "./actions/records/records-config-schemas";
import { recordStepPermissions } from "./actions/records/record-step-permissions";
import { missingPermissions } from "./missing-permissions";

// Problems with an UPDATE_RECORDS_FROM_RESPONSE step: the person turning it on must hold the permissions the step needs (reads, and the
// change permissions when auto-apply is on), and a company taken from an answer needs that question on the form.
export async function updateRecordsProblems(ctx: Ctx, formId: string | null, config: unknown): Promise<string[]> {
  const label = ACTION_LABEL.UPDATE_RECORDS_FROM_RESPONSE;
  const parsed = updateRecordsConfigSchema.safeParse(config ?? {});
  if (!parsed.success) return [];
  const needed = recordStepPermissions("UPDATE_RECORDS_FROM_RESPONSE", parsed.data).map((permission) => [permission.resource, permission.action] as const);
  const problems = await missingPermissions(ctx, needed, label);
  const answerKey = parsed.data.companyFrom.startsWith("answer:") ? parsed.data.companyFrom.slice("answer:".length) : null;
  if (answerKey !== null && formId !== null) {
    const question = await getScopedDb(ctx).formField.findFirst({ where: { formId, key: answerKey }, select: { id: true } });
    if (!question) problems.push("The question for the company is not on this form. Choose another question.");
  }
  return problems;
}
