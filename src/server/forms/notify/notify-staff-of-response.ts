import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { sendMail } from "@/lib/mail/send-mail";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { appLink } from "@/server/score/app-link";
import { loadResponsePdfData } from "@/server/forms/pdf/load-response-pdf-data";
import { renderResponsePdf } from "@/server/forms/render-response-pdf";
import { loadAttachmentRows } from "@/server/forms/responses/load-attachment-rows";
import { responseReference } from "@/server/forms/responses/response-reference";
import { buildStaffNoticeMail } from "./build-staff-notice-mail";
import { pickNoticeAttachments } from "./pick-notice-attachments";
import { planStaffNotice } from "./plan-staff-notice";
import { storeNoticePdf } from "./store-notice-pdf";
import { discardTemporaryNoticePdf } from "./discard-temporary-notice-pdf";

// Emails the form's staff about a new response, after the submit has committed. Never throws: a failure is logged and audited, and the
// respondent's submit is not affected. Sends only when staff have switched it on. The temporary PDF is discarded once the mail is handed over
// (every transport reads the bytes inside sendMail, so nothing reads it later).
export async function notifyStaffOfResponse(input: { workspaceId: string; formId: string; submissionId: string }): Promise<void> {
  const ctx = makeSystemCtx(input.workspaceId, "Form notice", ["forms:read", "companies:read"]);
  let temporary: { storedFileId: string; storageKey: string } | null = null;
  let recipientCount = 0;
  let mode: "attachments" | "link_only" = "link_only";
  try {
    const form = await getScopedDb(ctx).form.findFirst({ where: { id: input.formId, deletedAt: null }, select: { id: true, title: true, settings: true } });
    if (!form) return;
    const plan = planStaffNotice(readFormSettings(form.settings));
    if (!plan.send) return;
    recipientCount = plan.recipients.length;
    const data = await loadResponsePdfData(ctx, { formId: input.formId, submissionId: input.submissionId });
    const transport = await resolveMailTransport(ctx);
    const link = appLink("/documents/forms/" + input.formId + "/responses/" + input.submissionId) ?? null;
    const submittedText = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Singapore",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: false,
    }).format(data.submittedAt);
    const reference = responseReference(input.submissionId);
    const respondent = data.respondent === "" ? null : data.respondent;
    let pdf: { name: string; storedFileId: string; size: number } | null = null;
    let pdfFailed = false;
    if (plan.mode === "attachments") {
      // Without Chrome (or when the PDF cannot be made for another reason) staff still get the link-only email, which says so.
      try {
        const rendered = await renderResponsePdf(ctx, { formId: input.formId, submissionId: input.submissionId });
        const stored = await storeNoticePdf(ctx, rendered);
        temporary = { storedFileId: stored.storedFileId, storageKey: stored.storageKey };
        pdf = { name: rendered.name, storedFileId: stored.storedFileId, size: stored.size };
      } catch (err) {
        logUnexpectedError("Staff notice PDF could not be made; sending the link only", err);
        pdfFailed = true;
      }
    }
    const rows = (await loadAttachmentRows(ctx, [input.submissionId])).get(input.submissionId) ?? [];
    const uploads = rows.map((row, index) => ({ name: data.attachments[index] ?? row.name, storedFileId: row.fileId, size: row.sizeBytes }));
    const base = buildStaffNoticeMail({
      formTitle: form.title,
      reference,
      submittedText,
      respondent,
      link,
      mode: "attachments",
      attachedCount: uploads.length,
      omitted: uploads.length,
      pdfDropped: true,
    });
    const picked = pickNoticeAttachments({
      transport: transport.kind,
      base: { to: plan.recipients, ...base },
      pdf: plan.mode === "attachments" ? pdf : null,
      uploads: plan.mode === "attachments" ? uploads : [],
    });
    mode = pdf !== null && !picked.pdfDropped ? "attachments" : "link_only";
    const attachedUploads = picked.attached.length - (mode === "attachments" ? 1 : 0);
    const mail = buildStaffNoticeMail({
      formTitle: form.title,
      reference,
      submittedText,
      respondent,
      link,
      mode,
      attachedCount: Math.max(0, attachedUploads),
      omitted: picked.omitted,
      pdfDropped: picked.pdfDropped,
      pdfFailed,
    });
    await sendMail(ctx, {
      to: plan.recipients,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      attachments: mode === "attachments" ? picked.attached : [],
    });
    await discardTemporaryNoticePdf(ctx, temporary);
    temporary = null;
    await getScopedDb(ctx).$transaction((tx) =>
      writeAudit(tx, ctx, {
        action: "FORM_NOTICE_SENT",
        resource: "forms",
        resourceId: input.submissionId,
        summary: "Emailed the staff about a form response",
        after: { recipients: recipientCount, attached: mode === "attachments" ? picked.attached.length : 0, omitted: picked.omitted, mode },
      }),
    );
  } catch (err) {
    logUnexpectedError("Staff notice for a form response failed", err);
    await discardTemporaryNoticePdf(ctx, temporary);
    try {
      await getScopedDb(ctx).$transaction((tx) =>
        writeAudit(tx, ctx, {
          action: "FORM_NOTICE_FAILED",
          resource: "forms",
          resourceId: input.submissionId,
          summary: "Could not email the staff about a form response",
          after: { recipients: recipientCount, mode },
        }),
      );
    } catch (auditErr) {
      logUnexpectedError("Staff notice failure could not be audited", auditErr);
    }
  }
}
