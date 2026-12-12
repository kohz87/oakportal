import type { LoadedMailAttachment, MailMessage } from "./types";

export const OUTBOX_ID_HEADER = "X-Oakportal-Outbox-Id";

// The JSON body of Graph's sendMail for one mail: html when given, else text; To and Cc; the outbox id in a custom header; saved to Sent Items.
// Files go as fileAttachment entries, base64 once. https://learn.microsoft.com/en-us/graph/api/resources/fileattachment
// No "from": the mail is sent from the mailbox in the request path, and no other sender is allowed.
// https://learn.microsoft.com/en-us/graph/api/user-sendmail (message body) and
// https://learn.microsoft.com/en-us/graph/api/resources/message ("name them starting with x-")
export function buildGraphMessage(outboxId: string, msg: MailMessage, files: LoadedMailAttachment[] = []): unknown {
  const recipient = (address: string) => ({ emailAddress: { address } });
  return {
    message: {
      subject: msg.subject,
      body: msg.html ? { contentType: "HTML", content: msg.html } : { contentType: "Text", content: msg.text },
      toRecipients: msg.to.map(recipient),
      ccRecipients: (msg.cc ?? []).map(recipient),
      internetMessageHeaders: [{ name: OUTBOX_ID_HEADER, value: outboxId }],
      ...(files.length > 0
        ? {
            attachments: files.map((file) => ({
              "@odata.type": "#microsoft.graph.fileAttachment",
              name: file.name,
              contentType: file.contentType,
              contentBytes: Buffer.from(file.bytes).toString("base64"),
            })),
          }
        : {}),
    },
    saveToSentItems: true,
  };
}
