import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { sendMail } from "@/lib/mail/send-mail";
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
    select: { title: true, createdById: true },
  });
  if (!envelope) return false;
  // The sender must still be an active member of the workspace.
  const sender = (await listWorkspaceMembers(ctx)).find((member) => member.id === envelope.createdById);
  if (!sender) return false;
  const { mode } = await sendMail(ctx, {
    to: [sender.email],
    subject: "Declined: " + envelope.title,
    text:
      "Hello " + sender.name + ",\n\n" + decline.signerName + " declined to sign " + envelope.title +
      ". The envelope has stopped; nobody else can sign it.\n\nReason given: " + decline.reason,
  });
  return mode !== "outbox";
}
