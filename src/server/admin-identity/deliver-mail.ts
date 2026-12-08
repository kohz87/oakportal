// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { logger } from "@/lib/log/logger";
import { sendMail } from "@/lib/mail/send-mail";
import type { MailMessage } from "@/lib/mail/types";

// A failed send must not undo the invitation, so it is logged and reported: "sent", "failed", or "maybe_sent" (a Microsoft 365 send that
// timed out and may have gone out; it is never sent again automatically).
export async function deliverMail(ctx: Ctx, msg: MailMessage): Promise<"sent" | "maybe_sent" | "failed"> {
  try {
    await sendMail(ctx, msg);
    return "sent";
  } catch (err) {
    logger.error("Admin mail could not be sent", { workspaceId: ctx.workspaceId });
    return isMailMaybeSent(err) ? "maybe_sent" : "failed";
  }
}
