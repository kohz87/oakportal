import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { rethrowUniqueConflict } from "@/server/contacts/rethrow-unique-conflict";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertLiveForm } from "./assert-live-form";
import { createAutomationSchema } from "./schemas";

// Starts a new automation as a draft: a trigger, a form for a response trigger, and a name. It has no steps yet and does nothing until it is turned on.
export async function createAutomation(ctx: Ctx, input: unknown): Promise<{ id: string; name: string }> {
  assertNotAgent(ctx, "Automations can only be set up by a person.");
  const data = parseOrThrow(createAutomationSchema, input);
  await requirePermission(ctx, "automations", "update");
  if (ctx.userId === null) throw new PermissionError("Sign in as a member to set up an automation.");
  // Only a response trigger is about one form.
  const forResponses = data.trigger === "FORM_SUBMITTED";
  const formId = forResponses ? (data.formId ?? null) : null;
  if (forResponses && formId === null) throw new ValidationError("Choose the form this automation is for.");
  const form = formId === null ? null : await assertLiveForm(ctx, formId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    try {
      const row = await tx.automation.create({
        data: { workspaceId: ctx.workspaceId, name: data.name, trigger: data.trigger, formId, conditions: {}, status: "DRAFT", createdById: ctx.userId! },
        select: { id: true, name: true },
      });
      await writeAudit(tx, ctx, {
        action: "AUTOMATION_CREATED",
        resource: "automations",
        resourceId: row.id,
        summary: "Created automation " + row.name,
        after: { name: row.name, trigger: data.trigger, formId, formTitle: form?.title ?? null, status: "DRAFT" },
      });
      return row;
    } catch (err) {
      rethrowUniqueConflict(err, "An automation with this name already exists. Choose another name.");
    }
  });
}
