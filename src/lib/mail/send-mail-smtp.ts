import type { Ctx } from "@/lib/ctx/types";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { loadMailAttachments } from "./load-mail-attachments";
import { loadSmtpSettings } from "./load-smtp-settings";
import { recordOutbox } from "./record-outbox";
import { sendViaSmtp } from "./send-via-smtp";
import type { MailMessage } from "./types";

// SMTP mode: send first, then record the outcome as SENT or FAILED. Failures are rethrown.
export async function sendMailSmtp(ctx: Ctx, msg: MailMessage): Promise<string> {
  try {
    const settings = await loadSmtpSettings(ctx);
    await sendViaSmtp(settings, msg, await loadMailAttachments(ctx, "smtp", msg));
  } catch (err) {
    const error = errorMessage(err);
    const id = await recordOutbox(ctx, msg, "FAILED", error, undefined, "smtp");
    logger.error("smtp send failed", { outboxId: id, error });
    throw err;
  }
  return recordOutbox(ctx, msg, "SENT", undefined, undefined, "smtp");
}
