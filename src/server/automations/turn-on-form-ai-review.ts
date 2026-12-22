import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, PermissionError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertLiveForm } from "./assert-live-form";
import { checkStepDrafts } from "./check-step-drafts";
import { EnableRefusedError } from "./enable-refused-error";
import { holdAiReviewNeeds } from "./hold-ai-review-needs";
import { lockFormAutomations } from "./lock-form-automations";
import { problemsForAiConnector } from "./problems-for-ai-connector";
import { problemsForPermissions } from "./problems-for-permissions";
import { rethrowUniqueConflict } from "@/server/contacts/rethrow-unique-conflict";
import { formIdSchema } from "./schemas";
import { turnOnInTransaction } from "./turn-on-in-transaction";

const MAX_NAME = 200;

// "Turn on AI review" on the form page (DECISIONS 10): makes the automation "AI review: <form title>" (submitted response, no conditions, one AI
// review step) and turns it on, in one transaction, so a refusal leaves nothing behind. It makes nothing when the form already has an AI review
// automation, on or not.
export async function turnOnFormAiReview(ctx: Ctx, input: unknown): Promise<{ id: string; name: string }> {
  assertNotAgent(ctx, "Automations can only be set up by a person.");
  const { formId } = parseOrThrow(formIdSchema, input);
  await requirePermission(ctx, "automations", "update");
  await requirePermission(ctx, "automations", "approve");
  if (ctx.userId === null) throw new PermissionError("Sign in as a member to turn this on.");
  const form = await assertLiveForm(ctx, formId);
  const problems = [...(await problemsForPermissions(ctx, [{ actionType: "AI_REVIEW" }])), ...(await problemsForAiConnector(ctx))];
  if (problems.length > 0) throw new EnableRefusedError(problems);
  const [step] = checkStepDrafts("FORM_SUBMITTED", [{ actionType: "AI_REVIEW", config: {} }]);
  return getScopedDb(ctx).$transaction(async (tx) => {
    // The lock makes a second click wait, then find the first one's automation.
    await lockFormAutomations(tx, ctx.workspaceId, formId);
    await holdAiReviewNeeds(tx, ctx.workspaceId, formId);
    const there = await tx.automation.findMany({ where: { formId, trigger: "FORM_SUBMITTED", deletedAt: null }, select: { id: true } });
    const reviews = await tx.automationStep.count({ where: { automationId: { in: there.map((row) => row.id) }, actionType: "AI_REVIEW" } });
    if (reviews > 0) throw new ConflictError("This form already has an AI review automation. Open it to turn it on.");
    // Names are unique, archived automations included.
    const base = "AI review: " + form.title;
    let name = base.slice(0, MAX_NAME);
    for (let n = 2; await tx.automation.findFirst({ where: { name }, select: { id: true } }); n++) {
      const suffix = " (" + n + ")";
      name = base.slice(0, MAX_NAME - suffix.length) + suffix;
    }
    // Another form with the same title can take the name between the look and the write.
    const row = await tx.automation
      .create({
        data: { workspaceId: ctx.workspaceId, name, trigger: "FORM_SUBMITTED", formId, conditions: {}, status: "DRAFT", createdById: ctx.userId! },
        select: { id: true, name: true, status: true, revision: true, formId: true },
      })
      .catch((err: unknown) => rethrowUniqueConflict(err, "An automation with this name was made just now. Try again."));
    await tx.automationStep.create({
      data: { workspaceId: ctx.workspaceId, automationId: row.id, position: 0, actionType: step!.actionType, config: toInputJson(step!.config) },
    });
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_CREATED",
      resource: "automations",
      resourceId: row.id,
      summary: "Created automation " + row.name,
      after: { name: row.name, trigger: "FORM_SUBMITTED", formId, formTitle: form.title, steps: ["AI_REVIEW"], status: "DRAFT" },
    });
    await turnOnInTransaction(tx, ctx, row);
    return { id: row.id, name: row.name };
  });
}
