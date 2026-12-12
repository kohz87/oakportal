import type { Ctx } from "@/lib/ctx/types";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { loadEnvelopeSender } from "./load-envelope-sender";
import type { MailSender } from "./mail-types";

// The sender and firm names for the wording of an envelope's mails (see load-envelope-sender).
// Never throws: a blank name or any failure gives null, and the mail is worded without it.
export async function loadMailSender(ctx: Ctx, envelope: { id: string; createdById: string }): Promise<MailSender> {
  try {
    const { member, firmName } = await loadEnvelopeSender(ctx, envelope);
    return { senderName: member?.name.trim() || null, firmName };
  } catch (err) {
    logUnexpectedError("esigning mail sender", err);
    return { senderName: null, firmName: null };
  }
}
