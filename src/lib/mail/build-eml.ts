import { contentDisposition } from "@/lib/http/content-disposition";
import type { LoadedMailAttachment, MailMessage } from "./types";

// Builds an .eml-style text file for the outbox folder: headers, a blank line, then the body. With files the body is
// multipart/mixed: the text (or text and HTML) first, then one base64 part per file.
export function buildEml(id: string, msg: MailMessage, date: Date, files: LoadedMailAttachment[] = []): string {
  const headers = [
    "Message-ID: <" + id + "@oakportal.outbox>",
    "Date: " + date.toUTCString(),
    "From: Oakportal Outbox <outbox@oakportal.local>",
    "To: " + msg.to.join(", "),
    ...(msg.cc && msg.cc.length > 0 ? ["Cc: " + msg.cc.join(", ")] : []),
    "Subject: " + msg.subject,
    "MIME-Version: 1.0",
  ];
  const boundary = "oakportal-" + id;
  const body = !msg.html
    ? ["Content-Type: text/plain; charset=utf-8", "", msg.text]
    : [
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
      ];
  if (files.length === 0) return [...headers, ...body, ""].join("\r\n");
  const mixed = "oakportal-mixed-" + id;
  const parts = files.flatMap((file) => [
    "--" + mixed,
    "Content-Type: " + file.contentType + '; name="' + file.name.replace(/[^\x20-\x7e]|["\\]/g, "_") + '"',
    "Content-Transfer-Encoding: base64",
    "Content-Disposition: " + contentDisposition("attachment", file.name),
    "",
    Buffer.from(file.bytes).toString("base64").replace(/.{76}(?=.)/g, "$&\r\n"),
  ]);
  return [...headers, 'Content-Type: multipart/mixed; boundary="' + mixed + '"', "", "--" + mixed, ...body, ...parts, "--" + mixed + "--", ""].join("\r\n");
}
