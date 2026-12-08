import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { queueMail } from "@/lib/mail/queue-mail";
import { sendQueuedMail } from "@/lib/mail/send-queued-mail";
import type { MailMessage } from "@/lib/mail/types";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { resolveClientEmailRecipients } from "./resolve-client-email-recipients";
import { sendClientEmailSchema } from "./schemas";

export interface SendClientEmailResult {
  communicationId: string;
  sentTo: number;
  emailedContactIds: string[];
  failedContactIds: string[];
  // A Microsoft 365 send that timed out and may have gone out. Not in the two lists above; never send it again without checking Sent Items.
  maybeSentContactIds: string[];
  // Set only when a delivery failed, so the agent never has to guess whether to try again.
  note?: string;
}

const SENSITIVE = "Remove ID numbers and secrets from this email before it is sent.";

// Emails the chosen contacts of one live company. The Communication row and one outbox row per recipient are written in one
// transaction, so a record never exists without its mail. The mails are then delivered one by one, and every recipient is tried
// even after one fails. A failed delivery is reported by contact id, never retried silently, and written to the audit history and
// to the record ("Not delivered to: ..."), because the log stands: the send was really attempted.
export async function sendClientEmail(ctx: Ctx, input: unknown): Promise<SendClientEmailResult> {
  assertPersonOrAgentAct(ctx, "send_client_email", "Agents cannot email clients directly. A person has to do this.");
  const data = parseOrThrow(sendClientEmailSchema, input);
  await requirePermission(ctx, "communication", "create");
  await requirePermission(ctx, "contacts", "read");
  assertNoSensitiveText(data.subject, SENSITIVE);
  assertNoSensitiveText(data.body, SENSITIVE);
  const target = await resolveClientEmailRecipients(ctx, data.companyId, data.contactIds);
  const emails = target.recipients.map((recipient) => recipient.email);
  const sentAt = new Date();
  const scoped = getScopedDb(ctx);
  const queued = await scoped.$transaction(async (tx) => {
    const row = await tx.communication.create({
      data: {
        workspaceId: ctx.workspaceId,
        companyId: data.companyId,
        channel: "EMAIL_CHANNEL",
        direction: "OUTBOUND",
        subject: data.subject,
        body: data.body,
        fromUserId: ctx.userId,
        toEmails: emails,
        sentAt,
      },
    });
    // Text only, never html: the body is what the person typed, with no markup added.
    const mails: { id: string; message: MailMessage }[] = [];
    for (const email of emails) {
      mails.push(await queueMail(ctx, tx, { to: [email], subject: data.subject, text: data.body }));
    }
    return { communicationId: row.id, mails };
  });
  const emailedContactIds: string[] = [];
  const failedContactIds: string[] = [];
  const maybeSentContactIds: string[] = [];
  for (const [index, mail] of queued.mails.entries()) {
    const contactId = target.recipients[index].contactId;
    try {
      await sendQueuedMail(ctx, mail.id, mail.message);
      emailedContactIds.push(contactId);
    } catch (err) {
      (isMailMaybeSent(err) ? maybeSentContactIds : failedContactIds).push(contactId);
    }
  }
  const result: SendClientEmailResult = { communicationId: queued.communicationId, sentTo: emailedContactIds.length, emailedContactIds, failedContactIds, maybeSentContactIds };
  const namesOf = (ids: string[]) => target.recipients.filter((recipient) => ids.includes(recipient.contactId)).map((recipient) => recipient.name);
  const failedNames = namesOf(failedContactIds);
  const maybeSentNames = namesOf(maybeSentContactIds);
  // The audit rows are written after the sends, so the history never says "Emailed" for a mail that did not go. Nothing in the app
  // lists the outbox for a person to resend from, so a failure is recorded where staff look: the audit history and the record itself.
  await scoped.$transaction(async (tx) => {
    if (emailedContactIds.length > 0) {
      await writeAudit(tx, ctx, {
        action: "COMMUNICATION_EMAIL_SENT",
        resource: "communication",
        resourceId: queued.communicationId,
        summary: "Emailed " + emailedContactIds.length + " contact(s) of " + target.companyName + ": " + data.subject,
        after: { companyId: data.companyId, contactIds: emailedContactIds, subject: data.subject },
      });
    }
    if (failedContactIds.length > 0) {
      await writeAudit(tx, ctx, {
        action: "COMMUNICATION_EMAIL_FAILED",
        resource: "communication",
        resourceId: queued.communicationId,
        summary:
          "Email to " + target.companyName + " was not delivered to " + failedContactIds.length + " of " + emails.length + " contact(s): " + failedNames.join(", ") + ". Subject: " + data.subject,
        after: { companyId: data.companyId, contactIds: failedContactIds, subject: data.subject },
      });
    }
    if (maybeSentContactIds.length > 0) {
      await writeAudit(tx, ctx, {
        action: "COMMUNICATION_EMAIL_FAILED",
        resource: "communication",
        resourceId: queued.communicationId,
        summary:
          "Email to " + target.companyName + " may have been sent to " + maybeSentContactIds.length + " contact(s): " + maybeSentNames.join(", ") + ". Check the Sent Items of the shared mailbox before sending again. Subject: " + data.subject,
        after: { companyId: data.companyId, contactIds: maybeSentContactIds, subject: data.subject },
      });
    }
    const notes = [
      failedNames.length > 0 ? "Not delivered to: " + failedNames.join(", ") : "",
      maybeSentNames.length > 0 ? "May have been sent to (check Sent Items): " + maybeSentNames.join(", ") : "",
    ].filter((line) => line !== "");
    if (notes.length > 0) await tx.communication.update({ where: { id: queued.communicationId }, data: { body: data.body + "\n\n" + notes.join("\n") } });
  });
  // The call returns rather than throws: the email is already logged, so an error would invite a retry that mails the others twice.
  if (maybeSentContactIds.length > 0) {
    result.note =
      "Delivery to the contacts in maybeSentContactIds timed out and the email may have been sent. Do not send it again; check the Sent Items of the shared mailbox." +
      (failedContactIds.length > 0 ? " Delivery failed for the contacts in failedContactIds. A person must follow up with them." : "");
  } else if (failedContactIds.length > 0 && emailedContactIds.length === 0) {
    result.note = "Every delivery failed, so nobody was emailed. Do not send it again. A person must follow up with the contacts directly.";
  } else if (failedContactIds.length > 0) {
    result.note =
      "The email reached " + emailedContactIds.length + " contact(s), but delivery failed for the contacts in failedContactIds. Do not send it again to everyone. A person must follow up with the failed contacts.";
  }
  return result;
}
