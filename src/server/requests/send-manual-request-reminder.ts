import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { withSendGuard } from "@/server/esigning/with-send-guard";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";
import { requirePermission } from "@/lib/permissions/require-permission";
import { DAY_MS } from "@/lib/time/ms-constants";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRequestLink } from "./build-request-link";
import { buildRequestMail } from "./build-request-mail";
import { isRequestExpired } from "./is-request-expired";
import { publicBaseUrl } from "./public-base-url";
import { REQUEST_RESOURCE } from "./request-resource";
import { requestIdSchema } from "./schemas";

// What a manual reminder reports: how many recipients were mailed and, by name, who was not. A note is set only when nobody was
// reached, so the agent is told plainly that a person has to follow up.
export interface ManualReminderResult {
  sent: number;
  failedRecipients: string[];
  // Recipients (counted in sent) whose email may have gone out. Never send to them again without checking Sent Items.
  maybeSentRecipients: string[];
  note?: string;
}

// The scheduled reminder job writes this same action, so a manual reminder is stopped by a recent job reminder. The job does not read
// these rows (it follows nextReminderAt), so the reverse is not guaranteed. No new audit action needs registering.
const REMINDER_ACTION = "DOCUMENT_REQUEST_REMINDER_SENT";

// Sends a reminder about the items still waiting, on demand. Unlike the scheduled job, this does not depend on a reminder being
// due: requests an agent makes never have one due. Only a sent, open request with items still waiting gets one, and at most one
// per 24 hours. Mail goes to the request's recipients with the same text the job uses. The 24-hour check and the audit row are
// written together under a lock, before any mail goes out: the row records the attempt, so a crash after mailing cannot let a retry
// mail everyone again. The price is that a run where every mail failed also uses up the window; the result says so.
export async function sendManualRequestReminder(ctx: Ctx, requestId: string): Promise<ManualReminderResult> {
  assertPersonOrAgentAct(ctx, "send_request_reminder", "Agents cannot send reminders directly. A person has to do this.");
  const id = parseOrThrow(requestIdSchema, requestId);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  const scoped = getScopedDb(ctx);
  const request = await scoped.clientRequest.findFirst({
    where: { id },
    select: { companyId: true, message: true, dueDate: true, status: true, sentAt: true, expiresAt: true, publicTokenEncrypted: true },
  });
  if (!request) throw new NotFoundError("Document request not found.");
  if (!request.sentAt || request.status === "REQUEST_CANCELLED" || request.status === "REQUEST_RESOLVED") {
    throw new ConflictError("Only a sent, open request can be reminded.");
  }
  if (isRequestExpired(request.expiresAt, new Date())) throw new ConflictError("This request's link has expired, so it cannot be reminded.");
  if (!request.publicTokenEncrypted) throw new ConflictError("This request has no link to send.");
  const [company, recipients, items] = await Promise.all([
    scoped.company.findFirst({ where: { id: request.companyId, deletedAt: null }, select: { name: true } }),
    scoped.documentRequestRecipient.findMany({ where: { requestId: id }, select: { name: true, email: true }, orderBy: { createdAt: "asc" } }),
    scoped.documentRequestItem.findMany({
      where: { requestId: id, status: { not: "RECEIVED" } },
      select: { title: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);
  if (!company) throw new NotFoundError("Company not found.");
  if (items.length === 0) throw new ConflictError("Every item on this request is already received, so there is nothing to remind.");
  if (recipients.length === 0) throw new ConflictError("This request has no recipient to remind.");
  const link = buildRequestLink(publicBaseUrl(), decryptText(request.publicTokenEncrypted));
  // Two short steps with the mail outside any transaction: (1) check the 24 hours under a lock and write the audit row in the same
  // transaction, (2) send. withSendGuard also stops a parallel call in this process from mailing the same recipients at once.
  return withSendGuard("manual-request-reminder:" + id, async () => {
    await scoped.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"manual-request-reminder:" + id}))`;
        const recent = await tx.auditLog.count({
          where: { action: REMINDER_ACTION, resource: REQUEST_RESOURCE, resourceId: id, at: { gte: new Date(Date.now() - DAY_MS) } },
        });
        if (recent > 0) throw new ConflictError("A reminder for this request was already sent in the last 24 hours.");
        await writeAudit(tx, ctx, {
          action: REMINDER_ACTION,
          resource: REQUEST_RESOURCE,
          resourceId: id,
          summary: "Reminder for " + items.length + " open item(s) sent by hand to " + recipients.length + " recipient(s)",
          after: { recipients: recipients.length },
        });
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
    let delivered = 0;
    const failedRecipients: string[] = [];
    const maybeSentRecipients: string[] = [];
    for (const recipient of recipients) {
      const mail = buildRequestMail({
        companyName: company.name,
        recipientName: recipient.name,
        message: request.message,
        items: items.map((item) => item.title),
        link,
        dueDate: request.dueDate,
        reminder: true,
      });
      try {
        await sendMail(ctx, { to: [recipient.email], subject: mail.subject, text: mail.text });
        delivered += 1;
      } catch (err) {
        // A send that may have gone out counts as delivered: the 24-hour window is used up, so nothing mails it again.
        if (isMailMaybeSent(err)) {
          delivered += 1;
          maybeSentRecipients.push(recipient.name);
          continue;
        }
        failedRecipients.push(recipient.name);
      }
    }
    // Returned, never thrown: the audit row is already written, so an error here would invite a retry that the 24-hour rule refuses anyway.
    if (delivered === 0) {
      return {
        sent: 0,
        failedRecipients,
        maybeSentRecipients,
        note: "Every reminder email failed, so nobody was reminded. The 24-hour window for this request is now used up. A person must follow up with the recipients.",
      };
    }
    if (maybeSentRecipients.length > 0) {
      const note = "The email to " + maybeSentRecipients.join(", ") + " may have been sent: check the Sent Items of the shared mailbox before sending again.";
      await scoped.$transaction(async (tx) => {
        await writeAudit(tx, ctx, {
          action: "DOCUMENT_REQUEST_REMINDER_MAYBE_SENT",
          resource: REQUEST_RESOURCE,
          resourceId: id,
          summary: "The reminder for this request to " + maybeSentRecipients.join(", ") + " may have been sent: check the Sent Items of the shared mailbox",
        });
      });
      return { sent: delivered, failedRecipients, maybeSentRecipients, note };
    }
    return { sent: delivered, failedRecipients, maybeSentRecipients };
  });
}
