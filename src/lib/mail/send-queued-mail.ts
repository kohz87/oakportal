import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { buildEml } from "./build-eml";
import { getMailMode } from "./mail-mode";
import { loadSmtpSettings } from "./load-smtp-settings";
import { sendViaSmtp } from "./send-via-smtp";
import type { MailMessage } from "./types";

// Step two: delivers a mail queued by queueMail and marks its outbox row SENT. A failure marks it FAILED (the row and the
// audit written with it stay) and is rethrown.
export async function sendQueuedMail(ctx: Ctx, id: string, msg: MailMessage): Promise<void> {
  const scoped = getScopedDb(ctx);
  try {
    if (getMailMode() === "outbox") {
      await new LocalDiskProvider().put("outbox/" + id + ".txt", new TextEncoder().encode(buildEml(id, msg, new Date())));
    } else {
      await sendViaSmtp(await loadSmtpSettings(ctx), msg);
    }
  } catch (err) {
    await scoped.outboxEmail.update({ where: { id }, data: { status: "FAILED", error: errorMessage(err) } });
    throw err;
  }
  await scoped.outboxEmail.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
}
