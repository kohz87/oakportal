import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { sendMail } from "@/lib/mail/send-mail";
import { buildDeclinedMail } from "../mail/build-declined-mail";
import { loadMailSender } from "../mail/load-mail-sender";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";

// Tells the person who sent the envelope that a signer declined, with the signer's reason. Mail trouble never undoes
// the decline: the caller runs this after the decline has committed. True only when the mail left (the local outbox sends
// nothing); a mail error is thrown.
export async function notifySenderOfDecline(
  workspaceId: string,
  envelopeId: string,
  decline: { signerName: string; reason: string },
): Promise<boolean> {
  const ctx = makeSystemCtx(workspaceId, "E-signing", []);
  const envelope = await getScopedDb(ctx).esigningEnvelope.findFirst({
    where: { id: envelopeId },
    select: { id: true, title: true, createdById: true },
  });
  if (!envelope) return false;
  // The sender must still be an active member of the workspace.
  const sender = (await listWorkspaceMembers(ctx)).find((member) => member.id === envelope.createdById);
  if (!sender) return false;
  const { firmName } = await loadMailSender(ctx, envelope);
  const mail = buildDeclinedMail({ title: envelope.title, signerName: decline.signerName, reason: decline.reason, recipientName: sender.name, firmName });
  const { mode } = await sendMail(ctx, { to: [sender.email], ...mail });
  return mode !== "outbox";
}
