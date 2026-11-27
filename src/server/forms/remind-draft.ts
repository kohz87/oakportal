import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { sendMail } from "@/lib/mail/send-mail";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getDraftResumeUrl } from "./get-draft-resume-url";
import { draftRefSchema } from "./schemas";

// Emails the person who saved a draft their resume link. Needs an email address on the draft.
export async function remindDraft(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(draftRefSchema, input);
  await requirePermission(ctx, "forms", "update");
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({
    where: { id: data.draftId, formId: data.formId },
    select: { respondentEmail: true, respondentName: true },
  });
  if (!draft) throw new NotFoundError("Draft not found");
  if (!draft.respondentEmail) throw new ConflictError("This draft has no email address to remind.");
  const form = await scoped.form.findFirst({ where: { id: data.formId }, select: { title: true } });
  const link = await getDraftResumeUrl(ctx, data.formId, data.draftId);
  const greeting = draft.respondentName ? "Hello " + draft.respondentName + "," : "Hello,";
  await sendMail(ctx, {
    to: [draft.respondentEmail],
    subject: "Finish your form: " + (form?.title ?? "Form"),
    text: greeting + "\n\nYou saved part of a form and can carry on where you stopped:\n" + link + "\n",
  });
  await scoped.$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "FORM_DRAFT_REMINDED",
      resource: "forms",
      resourceId: data.formId,
      summary: "Sent a reminder for a saved form draft",
    });
  });
}
