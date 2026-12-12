import { logger } from "@/lib/log/logger";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { recordMailProblem } from "../record-mail-problem";
import { signingLinkUrl } from "./signing-link-url";

// Emails the link to signers whose turn just came. Only for envelopes sent by email; share-link envelopes are copied by staff.
export async function notifyActivatedSigners(workspaceId: string, envelopeId: string, recipientIds: string[]): Promise<void> {
  if (recipientIds.length === 0) return;
  const ctx = makeSystemCtx(workspaceId, "E-signing", []);
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { title: true, deliveryMethod: true, message: true, emailSubject: true } });
  if (!envelope || envelope.deliveryMethod !== "EMAIL") return;
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { id: { in: recipientIds } },
    select: { id: true, name: true, email: true, accessTokenEncrypted: true },
  });
  for (const r of recipients) {
    const url = signingLinkUrl(r.accessTokenEncrypted);
    if (!r.email || !url) continue;
    try {
      await sendMail(ctx, {
        to: [r.email],
        subject: envelope.emailSubject ?? "Please sign: " + envelope.title,
        text: (envelope.message ? envelope.message + "\n\n" : "") + "Hello " + r.name + ",\n\nPlease review and sign here: " + url,
      });
    } catch (err) {
      logger.error("signing mail failed", { envelopeId, error: err instanceof Error ? err.message : "unknown" });
      await recordMailProblem(ctx, { envelopeId, recipientId: r.id, mail: "invite", maybeSent: isMailMaybeSent(err) });
    }
  }
}
