import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { buildOutboundPlan, type OutboundPerson } from "./build-outbound-plan";
import { expiresAtFromDays } from "./expires-at-from-days";
import { loadEnvelope } from "./load-envelope";
import { loadMailSender } from "./mail/load-mail-sender";
import { envelopeOnlySchema } from "./schemas";

// The review step's "who gets what" for a draft. Reads only. mailOff is true when mail goes only to the local outbox.
export async function loadOutboundPlan(ctx: Ctx, input: unknown): Promise<{ mailOff: boolean; people: OutboundPerson[] }> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, envelopeId);
  const now = new Date();
  const scoped = getScopedDb(ctx);
  const [recipients, documents, assignments, sender] = await Promise.all([
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, name: true, email: true, type: true, removedAt: true, requiresAccessCode: true, signingOrder: true, signingGroup: true },
      // The order the completion mail loads people in, so a shared address is greeted by the same name.
      orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }],
    }),
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, fileName: true, visibility: true },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningRecipientDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { recipientId: true, documentId: true },
    }),
    loadMailSender(ctx, { id: envelope.id, createdById: ctx.userId ?? envelope.createdById }),
  ]);
  let mailOff = false;
  try {
    mailOff = (await resolveMailTransport(ctx)).kind === "outbox";
  } catch {
    mailOff = false;
  }
  const people = buildOutboundPlan({
    envelope: {
      title: envelope.title,
      emailSubject: envelope.emailSubject,
      message: envelope.message,
      deliveryMethod: envelope.deliveryMethod,
      signingOrder: envelope.signingOrder,
      certificateId: envelope.certificateId,
      notifySignersOnCompletion: envelope.notifySignersOnCompletion,
      copyCcOnCompletion: envelope.copyCcOnCompletion,
      completionCopyEmails: envelope.completionCopyEmails,
      attachCertificate: envelope.attachCertificate,
      expiresAt: envelope.expiryDays ? expiresAtFromDays(envelope.expiryDays, now) : envelope.expiresAt,
    },
    recipients,
    documents,
    assignments,
    sender,
    linksUnavailable: publicBaseUrl() === undefined,
    now,
  });
  return { mailOff, people };
}
