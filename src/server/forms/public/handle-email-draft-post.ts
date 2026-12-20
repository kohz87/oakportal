import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { queueMail } from "@/lib/mail/queue-mail";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendQueuedMail } from "@/lib/mail/send-queued-mail";
import { formatDate } from "@/lib/time/format-date";
import { z } from "zod";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { checkDraftEmailRate } from "./check-draft-email-rate";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { resolveDraftToken } from "./resolve-draft-token";

const emailSchema = z.string().trim().max(320).email();

// "Email me this link": sends a saved draft's resume link to an address the respondent types. Works without script (a plain
// post). Expired, unknown and other-form tokens all give the same answer, so tokens cannot be probed. The link is never
// logged or put in the audit row, and the typed address is never put in the page address.
export async function handleEmailDraftPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const token = draftTokenFromForm(form);
  // Every answer opens the page the person was on (the page parameter).
  const page = (formString(form, "page") ?? "").slice(0, 200) || null;
  const parsed = emailSchema.safeParse(formString(form, "email") ?? "");
  if (token === null) return formPagePath(target.publicId, { msg: "draft-expired", page });
  if (!parsed.success) return formPagePath(target.publicId, { draft: token, msg: "draft-email-invalid", page });
  const email = parsed.data;
  const resolved = await resolveDraftToken(token);
  if (!resolved || resolved.formId !== target.formId || resolved.workspaceId !== target.workspaceId) {
    return formPagePath(target.publicId, { msg: "draft-expired", page });
  }
  const scoped = getScopedDb(ctx);
  const now = new Date();
  const draft = await scoped.formDraft.findFirst({
    where: { id: resolved.draftId, formId: target.formId, expiresAt: { gt: now } },
    select: { id: true, expiresAt: true },
  });
  const published = draft
    ? await scoped.form.findFirst({ where: { id: target.formId, deletedAt: null, status: "PUBLISHED" }, select: { title: true } })
    : null;
  if (!draft || !published) return formPagePath(target.publicId, { draft: token, msg: "draft-expired", page });
  if (!(await checkDraftEmailRate(draft.id, target.formId))) return formPagePath(target.publicId, { draft: token, msg: "draft-email-rate", page });

  const link = buildFormPublicUrl(target.publicId, { kind: "draft", value: token });
  const until = formatDate(draft.expiresAt);
  const queued = await scoped.$transaction(async (tx) => {
    const mail = await queueMail(ctx, tx, {
      to: [email],
      subject: "Finish your form: " + published.title,
      text: "Hello,\n\nYou saved part of a form and can carry on where you stopped:\n" + link + "\n\nThe link works until " + until + " (Singapore time).\n",
    });
    await writeAudit(tx, ctx, {
      action: "FORM_DRAFT_LINK_EMAILED",
      resource: "forms",
      resourceId: draft.id,
      summary: "A respondent asked for their saved-draft link by email",
      after: { formId: target.formId, draftId: draft.id, recipient: email },
    });
    return mail;
  });
  try {
    await sendQueuedMail(ctx, queued.id, queued.message);
  } catch (err) {
    if (!isMailMaybeSent(err)) {
      await scoped.$transaction((tx) =>
        writeAudit(tx, ctx, {
          action: "FORM_DRAFT_LINK_EMAIL_FAILED",
          resource: "forms",
          resourceId: draft.id,
          summary: "Sending a saved-draft link by email failed",
          after: { formId: target.formId, draftId: draft.id },
        }),
      );
      return formPagePath(target.publicId, { draft: token, msg: "draft-email-failed", page });
    }
  }
  return formPagePath(target.publicId, { draft: token, msg: "draft-emailed", page });
}
