import type { Ctx } from "@/lib/ctx/types";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { buildEml } from "./build-eml";
import { loadMailAttachments } from "./load-mail-attachments";
import { loadSmtpSettings } from "./load-smtp-settings";
import { sendViaGraph } from "./send-via-graph";
import { sendViaSmtp } from "./send-via-smtp";
import type { MailTransport } from "./transport-types";
import type { MailMessage } from "./types";

// Hands one mail (already in the outbox as id) to the chosen transport. Throws when it could not be handed over.
export async function deliverMail(ctx: Ctx, transport: MailTransport, id: string, msg: MailMessage): Promise<void> {
  const files = await loadMailAttachments(ctx, transport.kind, msg);
  if (transport.kind === "outbox") {
    await new LocalDiskProvider().put("outbox/" + id + ".txt", new TextEncoder().encode(buildEml(id, msg, new Date(), files)));
  } else if (transport.kind === "smtp") {
    await sendViaSmtp(await loadSmtpSettings(ctx), msg, files);
  } else {
    await sendViaGraph(transport.setup, id, msg, {}, files);
  }
}
