import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { findSentCommunication } from "./find-sent-communication";
import { MAIL_BODY_NOTE, MAX_RECIPIENTS } from "./mailbox-sync-constants";
import type { MailMessage } from "./mail-message";
import type { MailboxTarget } from "./mailbox-target";

// Writes one matched email as a Communication on each of its companies, with a MailboxMessageLink that keeps it to one row per company
// however often (or in whichever folder) it is seen again. Returns how many Communication rows were created. No body is kept.
// A copy of a mail the app sent itself (see findSentCommunication) is linked to the row the send wrote and creates none.
// Each company's Communication and link go in one transaction; a link that already exists (a race) rolls that company's pair back.
export async function storeMailMessage(ctx: Ctx, target: MailboxTarget, message: MailMessage, companyIds: readonly string[]): Promise<number> {
  const scoped = getScopedDb(ctx);
  const known = await scoped.mailboxMessageLink.findMany({
    where: { internetMessageId: message.internetMessageId, companyId: { in: [...companyIds] } },
    select: { companyId: true },
  });
  const have = new Set(known.map((link) => link.companyId));
  const outbound = message.from === target.mailbox;
  let created = 0;
  for (const companyId of companyIds) {
    if (have.has(companyId)) continue;
    try {
      // The copy of a mail the app sent itself already has its row (written by the send): the copy is linked to it, not added again.
      const sent = outbound ? await findSentCommunication(ctx, companyId, message) : null;
      if (sent) {
        await scoped.$transaction(async (tx) => {
          if (!sent.hasExternalId || !sent.hasWebUrl) {
            await tx.communication.update({
              where: { id: sent.id },
              data: { ...(sent.hasExternalId ? {} : { externalMessageId: message.internetMessageId }), ...(sent.hasWebUrl ? {} : { webUrl: message.webLink }) },
            });
          }
          await tx.mailboxMessageLink.create({
            data: { workspaceId: ctx.workspaceId, connectorId: target.connectorId, internetMessageId: message.internetMessageId, companyId, communicationId: sent.id },
          });
        });
        continue;
      }
      await scoped.$transaction(async (tx) => {
        const row = await tx.communication.create({
          data: {
            workspaceId: ctx.workspaceId,
            companyId,
            channel: "EMAIL_CHANNEL",
            direction: outbound ? "OUTBOUND" : "INBOUND",
            subject: message.subject,
            body: MAIL_BODY_NOTE,
            fromEmail: message.from,
            toEmails: message.recipients.slice(0, MAX_RECIPIENTS),
            externalMessageId: message.internetMessageId,
            threadId: message.conversationId,
            sentAt: message.sentAt,
            webUrl: message.webLink,
          },
        });
        await tx.mailboxMessageLink.create({
          data: { workspaceId: ctx.workspaceId, connectorId: target.connectorId, internetMessageId: message.internetMessageId, companyId, communicationId: row.id },
        });
      });
      created++;
    } catch (err) {
      // Already linked (the same message twice in one page): nothing to add. Anything else is raised; Prisma's text is never logged.
      if ((err as { code?: unknown }).code !== "P2002") throw err;
    }
  }
  return created;
}
