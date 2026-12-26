import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { chooseCompanySchema } from "./choose-company-schema";
import { loadWaitingStep } from "./load-waiting-step";
import { resumeWaitingStep } from "./resume-waiting-step";

// "Choose company": a person picks the company for a step that waits for one. The choice is written into the run's stored definition (the
// settings of that step and of later ones), so the steps run with it, and the step goes back in the queue. Audited under the person's name. Needs the
// approve permission on automations and read on companies.
export async function resumeStepWithCompany(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "A company can only be chosen by a person.");
  const { stepRunId, companyId } = parseOrThrow(chooseCompanySchema, input);
  await requirePermission(ctx, "automations", "approve");
  await requirePermission(ctx, "companies", "read");
  const waiting = await loadWaitingStep(ctx, stepRunId, "company");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true, name: true } });
  if (!company) throw new ValidationError("That company is not available. Choose another.");
  const { step, definition, planned } = waiting;
  planned.config = { ...(planned.config ?? {}), chosenCompanyId: companyId };
  // The choice is for the whole run: a later step that works on the company (a document, a task, or the company handed to Score) with no choice of its own uses it too.
  for (const later of definition.steps ?? []) {
    const usesCompany = later.actionType === "PREPARE_DOCUMENT" || later.actionType === "START_TASK" || (later.actionType === "HAND_TO_SCORE" && later.config?.what === "company");
    if (usesCompany && Number(later.position) > step.position && !later.config?.chosenCompanyId) later.config = { ...(later.config ?? {}), chosenCompanyId: companyId };
  }
  return resumeWaitingStep(ctx, waiting, { action: "AUTOMATION_COMPANY_CHOSEN", name: company.name, after: { companyId: company.id } });
}
