import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { buildOutboundPlan, type OutboundPerson } from "./build-outbound-plan";
import { expiresAtFromDays } from "./expires-at-from-days";
import { loadEnvelope } from "./load-envelope";
import { loadEnvelopeSender } from "./mail/load-envelope-sender";
import { senderPersonOf } from "./mail/sender-person-of";
import { envelopeOnlySchema } from "./schemas";

// The review step's "who gets what" for a draft. Reads only. mailOff is true when mail goes only to the local outbox,
// senderMailed when the sender has an address to be mailed at, linksOn when large files can be sent as links.
export async function loadOutboundPlan(
  ctx: Ctx,
  input: unknown,
): Promise<{ mailOff: boolean; senderMailed: boolean; linksOn: boolean; people: OutboundPerson[] }> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, envelopeId);
  const now = new Date();
  const scoped = getScopedDb(ctx);
  const [recipients, documents, assignments, found] = await Promise.all([
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, name: true, email: true, type: true, removedAt: true, requiresAccessCode: true, signingOrder: true, signingGroup: true },
      // The order the completion mail loads people in, so a shared address is greeted by the same name.
      orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }],
    }),
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, fileName: true, visibility: true, fileSize: true },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningRecipientDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { recipientId: true, documentId: true },
    }),
    // Whoever is looking at the review step is who will send it.
    loadEnvelopeSender(ctx, { id: envelope.id, createdById: ctx.userId ?? envelope.createdById }).catch((err: unknown) => {
      logUnexpectedError("esigning mail sender", err);
      return null;
    }),
  ]);
  const member = found?.member ?? null;
  const sender = { senderName: member?.name.trim() || null, firmName: found?.firmName ?? null };
  const senderPerson = senderPersonOf(member);
  // As the sending code does when the way out cannot be read.
  const transport = (await resolveMailTransport(ctx).catch(() => null))?.kind ?? "smtp";
  const linksOn = publicBaseUrl() !== undefined;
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
      expiresAt: envelope.expiryDays ? expiresAtFromDays(envelope.expiryDays, now) : envelope.expiresAt,
    },
    recipients,
    documents,
    assignments,
    sender,
    senderPerson,
    linksUnavailable: !linksOn,
    transport,
    now,
  });
  return { mailOff: transport === "outbox", senderMailed: senderPerson !== null, linksOn, people };
}
