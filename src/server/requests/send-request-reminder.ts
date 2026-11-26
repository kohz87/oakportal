import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { sendMail } from "@/lib/mail/send-mail";
import { buildRequestLink } from "./build-request-link";
import { publicBaseUrl } from "./public-base-url";
import { buildRequestMail } from "./build-request-mail";
import { nextReminderAt } from "./next-reminder-at";
import { REQUEST_RESOURCE } from "./request-resource";

// Sends a reminder about the items still waiting. The reminder job calls this with a system ctx that holds the vault
// grants. With nothing left waiting, the reminder schedule is switched off.
export async function sendRequestReminder(ctx: Ctx, requestId: string, now: Date): Promise<{ sent: number }> {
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
    },
  });
  if (!request || !request.publicTokenEncrypted) return { sent: 0 };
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
    await sendMail(ctx, { to: [recipient.email], subject: mail.subject, text: mail.text });
  }
  await scoped.$transaction(async (tx) => {
    await tx.clientRequest.update({
      where: { id: requestId },
      data: { lastReminderAt: now, nextReminderAt: nextReminderAt(now, request.reminderIntervalDays) },
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_REMINDER_SENT",
      resource: REQUEST_RESOURCE,
      resourceId: requestId,
      summary: "Sent a reminder for " + items.length + " open item(s)",
    });
  });
  return { sent: recipients.length };
}
