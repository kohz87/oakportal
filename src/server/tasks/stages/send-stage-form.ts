import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { Ctx } from "@/lib/ctx/types";
import { createContactFormLink } from "@/server/forms/create-contact-form-link";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { isStageClaim } from "./is-stage-claim";
import { loadRunnableStage } from "./load-runnable-stage";
import { readStageSetting } from "@/server/pipelines/read-stage-setting";
import { recordStageLink } from "./record-stage-link";
import { requireTaskCompany } from "./require-task-company";
import { runStageSchema } from "./stage-run-schemas";
import { withStageClaim } from "./with-stage-claim";

// Form request stage: sends the chosen form as a personal link to the company's primary contact (the existing form link
// mechanism) and remembers the link on the stage. The stage completes when the response comes in (completeStagesLinkedTo
// from the public submit, or the stage job) or by hand.
export async function sendStageForm(ctx: Ctx, input: unknown): Promise<{ linkId: string; maybeSent: boolean }> {
  const { stageId } = parseOrThrow(runStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, stageId, "FORM_REQUEST");
  if (stage.linkedRecordId && !isStageClaim(stage.linkedRecordId)) throw new ConflictError("The form was already sent for this stage.");
  const companyId = requireTaskCompany(task.companyId);
  const formId = readStageSetting(stage.actionConfig, "formId");
  if (!formId) throw new ValidationError("Choose a form in the pipeline settings first.");
  const contact = (await listPrimaryRequestContacts(ctx, companyId))[0];
  if (!contact) throw new ValidationError("The company has no primary contact with an email address.");
  const form = await getScopedDb(ctx).form.findFirst({ where: { id: formId, deletedAt: null }, select: { title: true } });
  if (!form) throw new ValidationError("The chosen form no longer exists.");
  // Claim the stage before the link and the mail, so a double click sends one.
  return withStageClaim(ctx, stage.id, async () => {
    const link = await createContactFormLink(ctx, { formId, contactId: contact.contactId });
    let maybeSent = false;
    try {
      await sendMail(ctx, {
        to: [contact.email],
        subject: form.title,
        text: "Hello " + contact.name + ",\n\nPlease complete this form: " + link.url + "\n",
      });
    } catch (err) {
      // A send that may have gone out is recorded as sent: releasing the claim would let the next click mail the contact again.
      if (!isMailMaybeSent(err)) throw err;
      maybeSent = true;
    }
    await recordStageLink(ctx, {
      taskId: task.id,
      stageId: stage.id,
      linkedRecordId: link.linkId,
      action: "TASK_STAGE_FORM_SENT",
      summary: (maybeSent ? "The email with " : "Sent ") + form.title + (maybeSent ? " may have been sent (check Sent Items) to " : " to ") + contact.name + " for " + task.title,
    });
    return { linkId: link.linkId, maybeSent };
  });
}
