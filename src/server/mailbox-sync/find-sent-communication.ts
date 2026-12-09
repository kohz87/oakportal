import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { SENT_MATCH_WINDOW_MS } from "./mailbox-sync-constants";
import type { MailMessage } from "./mail-message";

// The Communication row the app itself wrote when it sent this mail (sendClientEmail), or null. The Sent Items copy has no marker that the
// sync may read (Learn does not document message headers for delta under Mail.ReadBasic), so it is matched by what the send wrote: the same
// company, an outbound email by a person (fromUserId set), the same subject, a send time within a few minutes, and every address of the
// copy among the row's recipients. A row whose copies are all linked already is complete and is not reused.
export async function findSentCommunication(ctx: Ctx, companyId: string, message: MailMessage): Promise<{ id: string; hasExternalId: boolean; hasWebUrl: boolean } | null> {
  if (message.sentAt === null) return null;
  const scoped = getScopedDb(ctx);
  const rows = await scoped.communication.findMany({
    where: {
      workspaceId: ctx.workspaceId,
      companyId,
      channel: "EMAIL_CHANNEL",
      direction: "OUTBOUND",
      fromUserId: { not: null },
      subject: message.subject,
      sentAt: { gte: new Date(message.sentAt.getTime() - SENT_MATCH_WINDOW_MS), lte: new Date(message.sentAt.getTime() + SENT_MATCH_WINDOW_MS) },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, toEmails: true, externalMessageId: true, webUrl: true },
  });
  const sent = new Set(message.recipients);
  const matches = rows.filter((row) => {
    const to = new Set(row.toEmails.map((address) => address.trim().toLowerCase()));
    return message.recipients.length > 0 && [...sent].every((address) => to.has(address));
  });
  // The send mails each recipient on its own, so a row has up to one Sent Items copy per address. A row that already has as many linked copies
  // as addresses is complete: another mail with the same subject is a different mail and gets its own row. (The link table does not say which
  // address a copy covered, so the count is what is checked.)
  const links = await scoped.mailboxMessageLink.findMany({ where: { communicationId: { in: matches.map((row) => row.id) } }, select: { communicationId: true } });
  const linkCount = new Map<string, number>();
  for (const link of links) linkCount.set(link.communicationId, (linkCount.get(link.communicationId) ?? 0) + 1);
  const open = matches.filter((row) => (linkCount.get(row.id) ?? 0) < new Set(row.toEmails.map((address) => address.trim().toLowerCase())).size);
  // A row with no copy yet is preferred, so two sends with the same subject each keep their own.
  const row = open.find((candidate) => !linkCount.has(candidate.id)) ?? open[0];
  return row ? { id: row.id, hasExternalId: row.externalMessageId !== null, hasWebUrl: row.webUrl !== null } : null;
}
