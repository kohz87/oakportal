import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { createAndSendDocumentRequest } from "@/server/requests/create-and-send-document-request";
import { PartialSendError } from "@/server/requests/partial-send-error";
import { REQUEST_RESOURCE } from "@/server/requests/request-resource";
import { assertLiveCompany } from "../assert-live-company";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

const SENSITIVE = "Remove ID numbers and secrets from this request before it is sent.";

// An act tool: the request is created and mailed at once, to the company's primary contacts with an email on file and nobody
// else. Reminders are off, so the request has no reminder schedule; a reminder is sent by send_request_reminder.
export const sendDocumentRequestTool = defineMcpTool({
  name: "send_document_request",
  inputShape: {
    companyId: z.string().trim().min(1).max(64),
    items: z.array(z.string().trim().min(1).max(200)).min(1).max(30),
    message: z.string().trim().max(2000).optional(),
    dueDate: z.iso.date().optional(),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, REQUEST_RESOURCE, "create");
    await assertLiveCompany(ctx, args.companyId);
    for (const text of [...args.items, args.message ?? ""]) assertNoSensitiveText(text, SENSITIVE);
    const recipients = await listPrimaryRequestContacts(ctx, args.companyId);
    if (recipients.length === 0) throw new ValidationError("This company has no primary contact with an email on file.");
    // Whatever happens after the request exists, the agent gets a result and never an error: an error invites a retry, which would
    // create a second request and mail the people who already got the first one a second link. Errors are only for before it was sent.
    const idsOf = (emails: string[]) =>
      recipients.filter((recipient) => emails.some((email) => email.toLowerCase() === recipient.email.toLowerCase())).map((r) => r.contactId);
    try {
      const sent = await createAndSendDocumentRequest(ctx, {
        companyId: args.companyId,
        items: args.items,
        message: args.message,
        dueDate: args.dueDate,
        reminderIntervalDays: 0,
        recipientContactIds: recipients.map((recipient) => recipient.contactId),
      });
      return { requestId: sent.id, sent: true, emailedContactIds: recipients.map((r) => r.contactId), failedContactIds: [] as string[] };
    } catch (err) {
      if (!(err instanceof PartialSendError)) throw err;
      return {
        requestId: err.requestId,
        sent: true,
        emailedContactIds: idsOf(err.deliveredEmails),
        failedContactIds: idsOf(err.failedEmails),
        maybeSentContactIds: idsOf(err.maybeSentEmails),
        note: "The request exists and was sent to some recipients, but not to the contacts in failedContactIds; the mail to maybeSentContactIds may have gone out. Do not create it again or send to those contacts again. A person has to follow up with the failed ones and check Sent Items for the others.",
      };
    }
  },
});
