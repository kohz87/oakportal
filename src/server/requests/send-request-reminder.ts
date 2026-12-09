import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { buildRequestLink } from "./build-request-link";
import { publicBaseUrl } from "./public-base-url";
import { buildRequestMail } from "./build-request-mail";
import { nextReminderAt } from "./next-reminder-at";
import { REQUEST_RESOURCE } from "./request-resource";

// Sends a reminder about the items still waiting. The reminder job calls this with a system ctx that holds the vault
// grants. With nothing left waiting, the reminder schedule is switched off. Only a sent, open request whose reminder is
// due gets one. The schedule moves forward first (a conditional update, so a second run in parallel sends nothing),
// then the mail goes out; if every send fails the schedule is put back.
export async function sendRequestReminder(ctx: Ctx, requestId: string, now: Date): Promise<{ sent: number }> {
  assertPersonWrite(ctx);
  await requirePermission(ctx, REQUEST_RESOURCE, "update");
  const scoped = getScopedDb(ctx);
  const request = await scoped.clientRequest.findFirst({
    where: { id: requestId },
    select: {
      companyId: true,
      message: true,
      dueDate: true,
      reminderIntervalDays: true,
      publicTokenEncrypted: true,
      status: true,
      sentAt: true,
      nextReminderAt: true,
      lastReminderAt: true,
    },
  });
  if (!request || !request.publicTokenEncrypted || !request.sentAt) return { sent: 0 };
  if (request.status === "REQUEST_CANCELLED" || request.status === "REQUEST_RESOLVED") return { sent: 0 };
  if (!request.nextReminderAt || request.nextReminderAt > now) return { sent: 0 };
  const [company, recipients, items] = await Promise.all([
    scoped.company.findFirst({ where: { id: request.companyId }, select: { name: true } }),
    scoped.documentRequestRecipient.findMany({
      where: { requestId },
      select: { name: true, email: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.documentRequestItem.findMany({
      where: { requestId, status: { not: "RECEIVED" } },
      select: { title: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);
  if (!company) return { sent: 0 };
  if (items.length === 0) {
    await scoped.clientRequest.update({ where: { id: requestId }, data: { nextReminderAt: null } });
    return { sent: 0 };
  }
  const link = buildRequestLink(publicBaseUrl(), decryptText(request.publicTokenEncrypted));
  const claimed = await scoped.clientRequest.updateMany({
    where: {
      id: requestId,
      sentAt: { not: null },
      status: { notIn: ["REQUEST_CANCELLED", "REQUEST_RESOLVED"] },
      nextReminderAt: { lte: now },
    },
    data: { lastReminderAt: now, nextReminderAt: nextReminderAt(now, request.reminderIntervalDays) },
  });
  if (claimed.count === 0) return { sent: 0 };
  let delivered = 0;
  let failure: unknown = null;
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
      // A send that may have gone out counts as delivered: the schedule stays moved, so it is never mailed again automatically.
      if (isMailMaybeSent(err)) {
        delivered += 1;
        continue;
      }
      failure = err;
      break;
    }
  }
  if (delivered === 0 && recipients.length > 0) {
    await scoped.clientRequest.updateMany({
      where: { id: requestId, lastReminderAt: now },
      data: { lastReminderAt: request.lastReminderAt, nextReminderAt: request.nextReminderAt },
    });
    throw failure;
  }
  await scoped.$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_REMINDER_SENT",
      resource: REQUEST_RESOURCE,
      resourceId: requestId,
      summary: "Sent a reminder for " + items.length + " open item(s)",
    });
  });
  return { sent: delivered };
}
