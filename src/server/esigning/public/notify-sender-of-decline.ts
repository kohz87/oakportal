import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { sendMail } from "@/lib/mail/send-mail";
import { buildDeclinedMail } from "../mail/build-declined-mail";
import { loadEnvelopeSender } from "../mail/load-envelope-sender";

// Tells the person who sent the envelope that a signer declined, with the signer's reason. Mail trouble never undoes
// the decline: the caller runs this after the decline has committed. "sent": the mail left. "mail-off": email is not set
// up here, so it only reached the local outbox. "no-sender": there is no active person to tell. A mail error is thrown.
export async function notifySenderOfDecline(
  workspaceId: string,
  envelopeId: string,
  decline: { signerName: string; reason: string },
): Promise<"sent" | "mail-off" | "no-sender"> {
  const ctx = makeSystemCtx(workspaceId, "E-signing", []);
  const envelope = await getScopedDb(ctx).esigningEnvelope.findFirst({
    where: { id: envelopeId },
    select: { id: true, title: true, createdById: true },
  });
  if (!envelope) return "no-sender";
  const { member, firmName } = await loadEnvelopeSender(ctx, envelope);
  if (!member) return "no-sender";
  const mail = buildDeclinedMail({ title: envelope.title, signerName: decline.signerName, reason: decline.reason, recipientName: member.name, firmName });
  const { mode } = await sendMail(ctx, { to: [member.email], ...mail });
  return mode === "outbox" ? "mail-off" : "sent";
}
