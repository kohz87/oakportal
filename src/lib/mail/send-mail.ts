import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getMailMode } from "./mail-mode";
import { mailMessageSchema } from "./mail-schema";
import { sendMailSmtp } from "./send-mail-smtp";
import { writeOutbox } from "./write-outbox";
import type { MailMessage } from "./types";

// The one entry point for sending email. MAIL_MODE picks the path.
export async function sendMail(
  ctx: Ctx,
  msg: MailMessage,
): Promise<{ id: string; mode: "outbox" | "smtp" }> {
  const valid = parseOrThrow(mailMessageSchema, msg);
  const mode = getMailMode();
  const id = mode === "outbox" ? await writeOutbox(ctx, valid) : await sendMailSmtp(ctx, valid);
  return { id, mode };
}
