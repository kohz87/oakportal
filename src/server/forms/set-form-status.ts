import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FormStatus } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listPublishReadiness } from "./list-publish-readiness";
import { resolvePresetOptions } from "./resolve-preset-options";
import { loadFormOrThrow } from "./load-form-or-throw";

// Moves a form between draft, published and archived. Publishing is refused while the readiness list (listPublishReadiness)
// has a blocker: no question, a show or hide rule Oakportal cannot check, choices that save the same answer, a rule that
// waits for a nested choice, or a required dropdown whose list is empty or missing (the last three are not checked again for a
// form that is already published). A refusal changes no status.
export async function setFormStatus(ctx: Ctx, formId: string, status: FormStatus) {
  await requirePermission(ctx, "forms", "update");
  const existing = await loadFormOrThrow(ctx, formId);
  if (status === "PUBLISHED") {
    // The same list the builder's readiness card shows, so the card and the refusal cannot disagree. Only blockers refuse.
    // A question linked to a list is read with the list's choices.
    const questions = await resolvePresetOptions(
      ctx,
      await getScopedDb(ctx).formField.findMany({
        where: { formId },
        orderBy: { position: "asc" },
        select: { id: true, label: true, key: true, type: true, inputType: true, subtext: true, placeholder: true, options: true, condition: true, validation: true, optionPresetId: true, isRequired: true, isReadOnly: true },
      }),
    );
    const { blockers } = listPublishReadiness({
      status: existing.status,
      questions: questions.map(({ subtext, ...question }) => ({ ...question, hint: subtext })),
      settings: existing.settings,
    });
    if (blockers.length > 0) throw new ValidationError(blockers.map((blocker) => blocker.message).join(" "));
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
