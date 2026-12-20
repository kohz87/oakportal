import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { sendMail } from "@/lib/mail/send-mail";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { responseReference } from "@/server/forms/responses/response-reference";
import { formPagePath } from "../form-page-path";
import { formString } from "../form-string";
import type { FormPostHandler } from "../run-form-post";
import { buildCopyMail } from "./build-copy-mail";
import { checkReceiptRate } from "./check-receipt-rate";
import { checkReceiptToken } from "./check-receipt-token";
import { makeReceiptToken } from "./make-receipt-token";
import { z } from "zod";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";

// "Email me a copy": the respondent's own stored email gets a link (7 days) to the answers. The address is taken only from the response, never from
// the post. Limits per response and per address; the audit entry has no address.
export const handleEmailCopyPost: FormPostHandler = async (ctx: Ctx, form, target) => {
  const token = formString(form, "r") ?? "";
  const now = Date.now();
  const checked = checkReceiptToken(token, target.formId, ["page"], now);
  if (!checked) return formPagePath(target.publicId, { done: true, msg: "copy-failed" });
  const system = makeSystemCtx(target.workspaceId, "Form respondent", ["forms:read"]);
  const db = getScopedDb(system);
  const submission = await db.formSubmission.findFirst({
    where: { id: checked.submissionId, formId: target.formId, deletedAt: null },
    select: { id: true, respondentEmail: true },
  });
  const address = (submission?.respondentEmail ?? "").trim().toLowerCase();
  const base = publicBaseUrl();
  if (!submission || !z.email().safeParse(address).success || base === undefined) {
    return formPagePath(target.publicId, { done: true, msg: "copy-failed" });
  }
  if (!(await checkReceiptRate({ kind: "mail", ip: ctx.ip, submissionId: submission.id, address }))) {
    return formPagePath(target.publicId, { done: true, receipt: token, msg: "copy-limit" });
  }
  const formRow = await db.form.findFirst({ where: { id: target.formId }, select: { title: true, settings: true } });
  // The form turned the download and copy actions off: nothing is sent.
  if (formRow && !readFormSettings(formRow.settings).completion.showPdfActions) return formPagePath(target.publicId, { done: true, msg: "copy-failed" });
  const mailToken = makeReceiptToken({ formId: target.formId, submissionId: submission.id, scope: "mail", nowMs: now });
  const link = base + "/f/" + target.publicId + "/answers?t=" + encodeURIComponent(mailToken);
  try {
    await sendMail(system, {
      to: [address],
      ...buildCopyMail({ formTitle: formRow?.title ?? "your form", reference: responseReference(submission.id), link }),
    });
  } catch (err) {
    logUnexpectedError("Copy of a form response could not be emailed", err);
    return formPagePath(target.publicId, { done: true, receipt: token, msg: "copy-failed" });
  }
  await db.$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "FORM_COPY_EMAILED",
      resource: "forms",
      resourceId: submission.id,
      summary: "Emailed the respondent a link to their answers",
    }),
  );
  return formPagePath(target.publicId, { done: true, receipt: token, msg: "copy-sent" });
};
