import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { readStoredFile } from "@/lib/storage/read-file";
import { mailAttachmentsFit } from "./mail-attachments-fit";
import type { MailTransportName } from "./transport-types";
import type { LoadedMailAttachment, MailMessage } from "./types";

// Reads the bytes of a mail's files when it is sent (they are never stored in the outbox row). Throws "too large" when they
// do not fit the transport, so a mail is never sent with some of its files missing. Read errors pass through unchanged.
export async function loadMailAttachments(ctx: Ctx, kind: MailTransportName, msg: MailMessage): Promise<LoadedMailAttachment[]> {
  const attachments = msg.attachments ?? [];
  if (attachments.length === 0) return [];
  const loaded: LoadedMailAttachment[] = [];
  for (const attachment of attachments) {
    const stored = await readStoredFile(ctx, attachment.storedFileId);
    loaded.push({ name: attachment.name, contentType: stored.file.mimeType, bytes: stored.bytes });
  }
  if (!mailAttachmentsFit(kind, msg, loaded.map((file) => file.bytes.byteLength))) {
    throw new AppError("The files are too large to attach. The email was not sent.", "MAIL_TOO_LARGE", 422);
  }
  return loaded;
}
