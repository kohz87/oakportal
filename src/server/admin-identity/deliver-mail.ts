// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
import type { Ctx } from "@/lib/ctx/types";
import { logger } from "@/lib/log/logger";
import { sendMail } from "@/lib/mail/send-mail";
import type { MailMessage } from "@/lib/mail/types";

// A failed send must not undo the invitation, so it is logged and reported as not sent.
export async function deliverMail(ctx: Ctx, msg: MailMessage): Promise<boolean> {
  try {
    await sendMail(ctx, msg);
    return true;
  } catch {
    logger.error("Admin mail could not be sent", { workspaceId: ctx.workspaceId });
    return false;
  }
}
