import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import type { MailSender } from "./mail-types";

// Who sent the envelope, for the wording of its mails. The sender is the person on the envelope's SENT event, else its creator.
// Never throws: a blank name or any failure gives null, and the mail is worded without it.
export async function loadMailSender(ctx: Ctx, envelope: { id: string; createdById: string }): Promise<MailSender> {
  try {
    const sent = await getScopedDb(ctx).esigningEnvelopeEvent.findFirst({
      where: { envelopeId: envelope.id, recipientId: null, action: "SENT" },
      select: { actorUserId: true },
      orderBy: { createdAt: "asc" },
    });
    const userId = sent?.actorUserId ?? envelope.createdById;
    const [members, firm] = await Promise.all([listWorkspaceMembers(ctx), getWorkspaceFirm(ctx.workspaceId)]);
    const member = members.find((item) => item.id === userId);
    return { senderName: member?.name.trim() || null, firmName: firm.name.trim() || null };
  } catch (err) {
    logUnexpectedError("esigning mail sender", err);
    return { senderName: null, firmName: null };
  }
}
