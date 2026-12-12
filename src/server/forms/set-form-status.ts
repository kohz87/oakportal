import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FormStatus } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertFormPublishableChoices } from "./assert-form-publishable-choices";
import { hasUnsupportedCondition } from "./has-unsupported-condition";
import { loadFormOrThrow } from "./load-form-or-throw";

// Moves a form between draft, published and archived. Publishing needs at least one question, and is refused while a
// question has a show or hide rule Oakportal cannot check, has choices that save the same answer, or has a rule that waits for a nested choice (not
// checked again for a form that is already published). A refusal changes no status.
export async function setFormStatus(ctx: Ctx, formId: string, status: FormStatus) {
  await requirePermission(ctx, "forms", "update");
  const existing = await loadFormOrThrow(ctx, formId);
  if (status === "PUBLISHED") {
    const questions = await getScopedDb(ctx).formField.findMany({ where: { formId }, orderBy: { position: "asc" }, select: { label: true, key: true, type: true, options: true, condition: true } });
    if (questions.length === 0) throw new ValidationError("Add at least one question before publishing.");
    const keys = new Set(questions.map((question) => question.key));
    const blocked = questions.filter((question) => hasUnsupportedCondition(question.condition, keys));
    if (blocked.length > 0) {
      const one = blocked.length === 1;
      const names = blocked.slice(0, 3).map((question) => question.label ?? "Untitled question").join(", ") + (blocked.length > 3 ? " and " + (blocked.length - 3) + " more" : "");
      throw new ValidationError(
        "Publishing is blocked: " + countNoun(blocked.length, "question") + (one ? " has a show or hide rule" : " have show or hide rules") +
          " that Oakportal cannot check (" + names + "). Fix or remove " + (one ? "the rule" : "the rules") + " first.",
      );
    }
    // A form that is already published is never refused here: the new checks apply only on the way to published.
    if (existing.status !== "PUBLISHED") assertFormPublishableChoices(questions);
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const form = await tx.form.update({
      where: { id: existing.id },
      data: { status, updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: status === "PUBLISHED" ? "FORM_PUBLISHED" : "FORM_STATUS_CHANGED",
      resource: "forms",
      resourceId: form.id,
      summary: "Set " + form.title + " to " + status.toLowerCase(),
    });
    return form;
  });
}
