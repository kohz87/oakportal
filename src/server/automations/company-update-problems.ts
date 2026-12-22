import type { Ctx } from "@/lib/ctx/types";
import { ACTION_LABEL } from "./automation-labels";
import type { AutomationTriggerName } from "./automation-kinds";
import { parseCompanySource } from "./actions/records/parse-company-source";
import { companyUpdateConfigSchema } from "./actions/records/records-config-schemas";
import { recordStepPermissions } from "./actions/records/record-step-permissions";
import { missingPermissions } from "./missing-permissions";

// Problems with a PROPOSE_COMPANY_UPDATE step: it works only for a completed signing, each source must be one this build reads, and the
// person turning it on must hold the permissions the step needs (company reads, and company changes when auto-apply is on).
export async function companyUpdateProblems(ctx: Ctx, trigger: AutomationTriggerName, config: unknown): Promise<string[]> {
  const label = ACTION_LABEL.PROPOSE_COMPANY_UPDATE;
  const parsed = companyUpdateConfigSchema.safeParse(config ?? {});
  if (!parsed.success) return [];
  const problems: string[] = [];
  if (trigger !== "ENVELOPE_COMPLETED") problems.push(label + " works only when a signing is completed.");
  for (const row of parsed.data.fields) {
    const source = parseCompanySource(row.source);
    if (!source) problems.push("The source for a company field is not valid. Check it in the step.");
    else if (source.kind === "answer") problems.push("A completed signing has no form answers to take a value from. Change the source of that field.");
  }
  const needed = recordStepPermissions("PROPOSE_COMPANY_UPDATE", parsed.data).map((permission) => [permission.resource, permission.action] as const);
  problems.push(...(await missingPermissions(ctx, needed, label)));
  return problems;
}
