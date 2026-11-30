import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { sendMail } from "@/lib/mail/send-mail";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { assertFormsPerson } from "./assert-forms-person";
import { REMINDER_PER_DRAFT_MS, REMINDER_PER_FORM } from "./draft-reminder-limits";
import { getDraftResumeUrl } from "./get-draft-resume-url";
import { draftRefSchema } from "./schemas";

const ACTION = "FORM_DRAFT_REMINDED";

// Emails the person who saved a draft their resume link. The address is whatever the respondent typed on the public form, so
// it is checked, and the greeting never uses the typed name. One reminder per draft per 24 hours and five per form per hour,
// counted only for reminders that were delivered; an expired draft or a form that is not live is refused. The throttle check,
// the mail and the audit row (draft id, form id and recipient) run under one lock per form.
export async function remindDraft(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(draftRefSchema, input);
  await requirePermission(ctx, "forms", "update");
  if (!agentActPasses(ctx, "remind_form_draft")) assertFormsPerson(ctx);
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({
    where: { id: data.draftId, formId: data.formId },
    select: { respondentEmail: true, expiresAt: true },
  });
  if (!draft) throw new NotFoundError("Draft not found");
  if (!draft.respondentEmail) throw new ConflictError("This draft has no email address to remind.");
  const email = z.email().safeParse(draft.respondentEmail.trim());
  if (!email.success) throw new ConflictError("The email address saved on this draft is not valid, so it cannot be reminded.");
  if (draft.expiresAt.getTime() <= Date.now()) throw new ConflictError("This draft has expired, so its link no longer works. Extend it first.");
  const form = await scoped.form.findFirst({ where: { id: data.formId, deletedAt: null }, select: { title: true, status: true } });
  if (!form) throw new NotFoundError("Form not found");
  if (form.status !== "PUBLISHED") throw new ConflictError("This form is not live, so its drafts cannot be reminded.");
  const link = await getDraftResumeUrl(ctx, data.formId, data.draftId);

  // The lock stays held until the mail has gone out, and the audit row that the limits count is written only after it was delivered:
  // a failed send (the error is thrown and the transaction rolls back) does not block the draft or the form.
  await scoped.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"remind-draft:" + data.formId}))`;
      const now = Date.now();
      const sameDraft = await tx.auditLog.count({
        where: { action: ACTION, resource: "forms", resourceId: data.draftId, at: { gte: new Date(now - REMINDER_PER_DRAFT_MS) } },
      });
      if (sameDraft > 0) throw new ConflictError("A reminder for this draft was already sent in the last 24 hours.");
      // Counted by form id (kept in the audit row), not by the form's current drafts.
      const sameForm = await tx.auditLog.count({
        where: { action: ACTION, resource: "forms", at: { gte: new Date(now - REMINDER_PER_FORM.windowMs) }, after: { path: ["formId"], equals: data.formId } },
      });
      if (sameForm >= REMINDER_PER_FORM.limit) throw new ConflictError("This form has had too many reminders this hour. Try again later.");
      await sendMail(ctx, {
        to: [email.data],
        subject: "Finish your form: " + form.title,
        text: "Hello,\n\nYou saved part of a form and can carry on where you stopped:\n" + link + "\n",
      });
      await writeAudit(tx, ctx, {
        action: ACTION,
        resource: "forms",
        resourceId: data.draftId,
        summary: "Sent a reminder for a saved form draft to " + email.data,
        after: { formId: data.formId, draftId: data.draftId, recipient: email.data },
      });
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
}
