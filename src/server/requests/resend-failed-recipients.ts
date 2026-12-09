import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { buildRequestLink } from "./build-request-link";
import { buildRequestMail } from "./build-request-mail";
import { publicBaseUrl } from "./public-base-url";
import { REQUEST_RESOURCE } from "./request-resource";
import { requestIdSchema } from "./schemas";

// "Send again" for a partly sent request: mails the link only to the recipients who were never emailed (notifiedAt empty),
// so the others are not mailed twice. Each recipient is claimed first with a conditional update (notifiedAt still empty), so
// a double click or two staff at once cannot mail the same person twice; a claim whose mail fails is released again.
// If some fail again the error says so.
export async function resendFailedRecipients(ctx: Ctx, requestId: string): Promise<{ id: string; sent: number; failed: number }> {
  assertPersonWrite(ctx);
  const id = parseOrThrow(requestIdSchema, requestId);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  const scoped = getScopedDb(ctx);
  const request = await scoped.clientRequest.findFirst({
    where: { id },
    select: { companyId: true, message: true, dueDate: true, status: true, sentAt: true, publicTokenEncrypted: true },
  });
  if (!request) throw new NotFoundError("Document request not found.");
  if (!request.sentAt || !request.publicTokenEncrypted) throw new ConflictError("This request has not been sent yet.");
  if (request.status === "REQUEST_CANCELLED" || request.status === "REQUEST_RESOLVED") {
    throw new ConflictError("This request is closed, so it cannot be sent again.");
  }
  const [company, recipients, items] = await Promise.all([
    scoped.company.findFirst({ where: { id: request.companyId }, select: { name: true } }),
    scoped.documentRequestRecipient.findMany({
      where: { requestId: id, notifiedAt: null },
      select: { id: true, name: true, email: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.documentRequestItem.findMany({
      where: { requestId: id, status: { not: "RECEIVED" } },
      select: { title: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);
  if (!company) throw new NotFoundError("Company not found.");
  if (recipients.length === 0) throw new ConflictError("Everyone on this request has already been emailed.");
  const link = buildRequestLink(publicBaseUrl(), decryptText(request.publicTokenEncrypted));
  const delivered: string[] = [];
  let failed = 0;
  let maybeSent = 0;
  for (const recipient of recipients) {
    const claimed = await scoped.documentRequestRecipient.updateMany({ where: { id: recipient.id, notifiedAt: null }, data: { notifiedAt: new Date() } });
    if (claimed.count === 0) continue;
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
      delivered.push(recipient.id);
    } catch (err) {
      // A send that may have gone out keeps its claim (notifiedAt), so "Send again" does not offer it and nothing mails it twice.
      if (isMailMaybeSent(err)) {
        maybeSent += 1;
        continue;
      }
      failed += 1;
      await scoped.documentRequestRecipient.updateMany({ where: { id: recipient.id }, data: { notifiedAt: null } });
    }
  }
  // Written whenever a claim is kept, delivered or not: a recipient whose mail may have gone out is no longer offered "Send again".
  if (delivered.length > 0 || maybeSent > 0) {
    await scoped.$transaction(async (tx) => {
      await writeAudit(tx, ctx, {
        action: "DOCUMENT_REQUEST_SENT",
        resource: REQUEST_RESOURCE,
        resourceId: id,
        summary:
          "Sent a document request for " + company.name + " again to " + delivered.length + " recipient(s) who had not received it" +
          (maybeSent > 0 ? "; " + maybeSent + " more may have been sent (check the Sent Items of the shared mailbox)" : ""),
      });
    });
  }
  if (delivered.length === 0 && failed === 0 && maybeSent === 0) throw new ConflictError("Someone else is already sending this request again.");
  if (failed > 0 || maybeSent > 0) {
    const maybeText = maybeSent > 0 ? " " + maybeSent + " may have been sent: check the Sent Items of the shared mailbox before sending again." : "";
    const failedText =
      failed === 0
        ? ""
        : delivered.length > 0 || maybeSent > 0
          ? " " + failed + " could not be emailed. Check the outbox."
          : "No one could be emailed. Check the outbox.";
    throw new ConflictError((delivered.length > 0 ? "Sent to " + delivered.length + "." : "") + maybeText + failedText);
  }
  return { id, sent: delivered.length, failed };
}
