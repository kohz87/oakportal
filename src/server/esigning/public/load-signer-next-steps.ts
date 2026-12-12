import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { eventMailOutcome } from "../event-mail-outcome";
import { planCompletionCopies } from "./plan-completion-copies";

// What the finished pages may promise a signer, read once for the page. Nothing here is needed to sign, decline or
// download, so a failure here shows the page without these promises (NO_NEXT_STEPS) and is logged.
export interface SignerNextSteps {
  senderName: string | null;
  copyByEmail: boolean;
  linkByEmail: boolean;
  senderToldOfDecline: boolean;
}

export const NO_NEXT_STEPS: SignerNextSteps = { senderName: null, copyByEmail: false, linkByEmail: false, senderToldOfDecline: false };

// Reads the sender's name, the promises about email and whether the sender was told of a decline. The sender's name is
// withheld while the code gate is closed, so a stranger with the link never learns who sent it.
export async function loadSignerNextSteps(
  ctx: Ctx,
  input: { envelopeId: string; recipientId: string; accessVerified: boolean },
): Promise<SignerNextSteps> {
  try {
    const scoped = getScopedDb(ctx);
    const envelope = await scoped.esigningEnvelope.findFirst({
      where: { id: input.envelopeId },
      select: {
        createdById: true,
        status: true,
        deliveryMethod: true,
        notifySignersOnCompletion: true,
        copyCcOnCompletion: true,
        completionCopyEmails: true,
      },
    });
    const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
      where: { id: input.recipientId, envelopeId: input.envelopeId },
      select: { email: true, requiresAccessCode: true },
    });
    if (!envelope || !recipient) throw new Error("Signer next steps: envelope or recipient not found");

    const hasBase = publicBaseUrl() !== undefined;
    // The local outbox delivers nothing, so no email is promised through it, nor when the way out cannot be read.
    const transport = await resolveMailTransport(ctx).catch(() => null);
    const mailLeaves = transport !== null && transport.kind !== "outbox";
    const email = recipient.email?.trim() ?? "";

    let senderName: string | null = null;
    if (!recipient.requiresAccessCode || input.accessVerified) {
      // Active members only: someone who has left is not who to ask, and the decline notice does not reach them either.
      const userName = (await listWorkspaceMembers(ctx)).find((member) => member.id === envelope.createdById)?.name.trim();
      senderName = userName || (await getWorkspaceFirm(ctx.workspaceId)).name.trim() || null;
    }

    let copyByEmail = false;
    if (mailLeaves && hasBase && email !== "") {
      const recipients = await scoped.esigningEnvelopeRecipient.findMany({
        where: { envelopeId: input.envelopeId },
        select: { id: true, name: true, email: true, type: true, removedAt: true },
      });
      const copies = planCompletionCopies({
        notifySignersOnCompletion: envelope.notifySignersOnCompletion,
        copyCcOnCompletion: envelope.copyCcOnCompletion,
        completionCopyEmails: envelope.completionCopyEmails,
        recipients,
        documents: [],
        assignments: [],
      });
      copyByEmail = copies.some((copy) => copy.email.trim().toLowerCase() === email.toLowerCase());
    }

    const linkByEmail = mailLeaves && hasBase && email !== "" && envelope.deliveryMethod === "EMAIL";

    let senderToldOfDecline = false;
    if (envelope.status === "DECLINED") {
      const sent = await scoped.esigningEnvelopeEvent.findMany({
        where: { envelopeId: input.envelopeId, action: "EMAIL_SENT" },
        select: { metadata: true },
      });
      senderToldOfDecline = sent.some((event) => {
        const outcome = eventMailOutcome(event.metadata);
        return outcome.mail === "decline" && !outcome.maybeSent;
      });
    }

    return { senderName, copyByEmail, linkByEmail, senderToldOfDecline };
  } catch (err) {
    logUnexpectedError("Could not load what the signer is told next", err);
    return NO_NEXT_STEPS;
  }
}
