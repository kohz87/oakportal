import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { PartialSendError } from "./partial-send-error";
import { buildRequestLink } from "./build-request-link";
import { publicBaseUrl } from "./public-base-url";
import { buildRequestMail } from "./build-request-mail";
import { nextReminderAt } from "./next-reminder-at";
import { REQUEST_RESOURCE } from "./request-resource";
import { requestExpiresAt } from "./request-expiry";
import { requestIdSchema } from "./schemas";

// Marks a draft request as sent and emails each recipient the link. A request that is already sent, cancelled or
// resolved is a conflict. sentAt is claimed first with a conditional update, so two clicks cannot both send; if no
// mail goes out the claim is released, and if only some do (or one may have gone out), the request stays sent and a PartialSendError says so; a recipient whose mail may have been sent is claimed like a delivered one. Every recipient is tried, even after one fails.
export async function sendDocumentRequest(ctx: Ctx, requestId: string): Promise<{ id: string; sent: number }> {
  assertPersonOrAgentAct(ctx, "send_document_request", "Agents cannot change vault documents directly.");
  const id = parseOrThrow(requestIdSchema, requestId);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  const scoped = getScopedDb(ctx);
  const request = await scoped.clientRequest.findFirst({
    where: { id },
    select: {
      companyId: true,
      message: true,
      dueDate: true,
      expiresAt: true,
      status: true,
      sentAt: true,
      remindersEnabled: true,
      reminderIntervalDays: true,
      publicTokenEncrypted: true,
    },
  });
  if (!request) throw new NotFoundError("Document request not found.");
  if (request.status === "REQUEST_CANCELLED") throw new ConflictError("This request was cancelled, so it cannot be sent.");
  if (request.status === "REQUEST_RESOLVED") throw new ConflictError("This request is already resolved, so it cannot be sent.");
  if (request.sentAt) throw new ConflictError("This request has already been sent.");
  if (!request.publicTokenEncrypted) throw new ConflictError("This request has no link to send.");
  const [company, recipients, items] = await Promise.all([
    scoped.company.findFirst({ where: { id: request.companyId }, select: { name: true } }),
    scoped.documentRequestRecipient.findMany({
      where: { requestId: id },
      select: { name: true, email: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.documentRequestItem.findMany({
      where: { requestId: id },
      select: { title: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);
  if (!company) throw new NotFoundError("Company not found.");
  if (recipients.length === 0) throw new ValidationError("Add at least one recipient before sending.");
  const link = buildRequestLink(publicBaseUrl(), decryptText(request.publicTokenEncrypted));
  const sentAt = new Date();
  const claimed = await scoped.clientRequest.updateMany({
    where: { id, sentAt: null, status: { notIn: ["REQUEST_CANCELLED", "REQUEST_RESOLVED"] } },
    data: {
      status: "REQUEST_WAITING_CLIENT",
      sentAt,
      expiresAt: requestExpiresAt(request.dueDate, sentAt),
      nextReminderAt: request.remindersEnabled ? nextReminderAt(sentAt, request.reminderIntervalDays) : null,
    },
  });
  if (claimed.count === 0) throw new ConflictError("This request has already been sent.");
  const delivered: string[] = [];
  const failedEmails: string[] = [];
  // A send that may have gone out keeps its claim (notifiedAt) like a delivered one, so "Send again" never offers it.
  const maybeSentEmails: string[] = [];
  let failure: unknown = null;
  for (const recipient of recipients) {
    const mail = buildRequestMail({
      companyName: company.name,
      recipientName: recipient.name,
      message: request.message,
      items: items.map((item) => item.title),
      link,
      dueDate: request.dueDate,
      reminder: false,
    });
    try {
      await sendMail(ctx, { to: [recipient.email], subject: mail.subject, text: mail.text });
      delivered.push(recipient.email);
    } catch (err) {
      if (isMailMaybeSent(err)) {
        maybeSentEmails.push(recipient.email);
        continue;
      }
      failure = err;
      failedEmails.push(recipient.email);
    }
  }
  if (delivered.length === 0 && maybeSentEmails.length === 0) {
    await scoped.clientRequest.updateMany({
      where: { id, sentAt },
      data: { status: "REQUEST_PENDING", sentAt: null, expiresAt: request.expiresAt, nextReminderAt: null },
    });
    throw failure;
  }
  await scoped.$transaction(async (tx) => {
    await tx.documentRequestRecipient.updateMany({
      where: { requestId: id, email: { in: [...delivered, ...maybeSentEmails] } },
      data: { notifiedAt: sentAt },
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_SENT",
      resource: REQUEST_RESOURCE,
      resourceId: id,
      summary:
        "Sent a document request for " + company.name + " to " + delivered.length + " recipient(s)" +
        (maybeSentEmails.length > 0 ? "; " + maybeSentEmails.length + " may have been sent (check Sent Items of the shared mailbox)" : ""),
    });
  });
  if (failure || maybeSentEmails.length > 0) throw new PartialSendError(id, delivered, failedEmails, maybeSentEmails);
  return { id, sent: delivered.length };
}
