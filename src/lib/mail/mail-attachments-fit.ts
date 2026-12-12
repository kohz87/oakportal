import { buildGraphMessage } from "./build-graph-message";
import type { MailTransportName } from "./transport-types";
import type { MailMessage } from "./types";

// Microsoft Graph: "Write requests in the Microsoft Graph API have a size limit of 4 MB" (sometimes lower).
// https://learn.microsoft.com/en-us/graph/use-the-api
// Above 3 MB a file needs an upload session (permission Mail.ReadWrite, which this install has not granted); the request limit
// below keeps the files under that. https://learn.microsoft.com/en-us/graph/outlook-large-attachments
export const GRAPH_MAIL_REQUEST_BYTES = 4_000_000;
// SMTP and the local outbox: the raw files in total (the limit Oakcloud uses).
export const MAIL_ATTACHMENT_TOTAL_BYTES = 20 * 1024 * 1024;

// Whether the files of one mail fit the transport in use. sizes[i] is the byte size of msg.attachments[i].
// Graph counts the whole JSON request: the message with each file base64-encoded (4 bytes for every 3, padded).
export function mailAttachmentsFit(kind: MailTransportName, msg: MailMessage, sizes: readonly number[]): boolean {
  if (sizes.length === 0) return true;
  if (kind !== "graph") return sizes.reduce((sum, size) => sum + size, 0) <= MAIL_ATTACHMENT_TOTAL_BYTES;
  const placeholders = sizes.map((_, i) => ({
    name: msg.attachments?.[i]?.name ?? "file.pdf",
    contentType: "application/pdf",
    bytes: new Uint8Array(),
  }));
  const json = Buffer.byteLength(JSON.stringify(buildGraphMessage("x".repeat(40), msg, placeholders)), "utf8");
  const encoded = sizes.reduce((sum, size) => sum + 4 * Math.ceil(size / 3), 0);
  return json + encoded <= GRAPH_MAIL_REQUEST_BYTES;
}
