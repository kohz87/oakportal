import type { MailMessage } from "./types";

// Builds an .eml-style text file for the outbox folder: headers, a blank line, then the body.
export function buildEml(id: string, msg: MailMessage, date: Date): string {
  const headers = [
    "Message-ID: <" + id + "@oakportal.outbox>",
    "Date: " + date.toUTCString(),
    "From: Oakportal Outbox <outbox@oakportal.local>",
    "To: " + msg.to.join(", "),
    ...(msg.cc && msg.cc.length > 0 ? ["Cc: " + msg.cc.join(", ")] : []),
    "Subject: " + msg.subject,
    "MIME-Version: 1.0",
  ];
  if (!msg.html) {
    return [...headers, "Content-Type: text/plain; charset=utf-8", "", msg.text, ""].join("\r\n");
  }
  const boundary = "oakportal-" + id;
  return [
    ...headers,
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    "Content-Type: text/plain; charset=utf-8",
    "",
    msg.text,
    "--" + boundary,
    "Content-Type: text/html; charset=utf-8",
    "",
    msg.html,
    "--" + boundary + "--",
    "",
  ].join("\r\n");
}
