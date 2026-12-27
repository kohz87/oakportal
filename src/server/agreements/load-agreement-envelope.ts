import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { effectiveEnvelopeStatus } from "@/server/esigning/effective-envelope-status";
import { draftsWithoutSigners } from "@/server/esigning/drafts-without-signers";
import { eventMailOutcome } from "@/server/esigning/event-mail-outcome";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";

export type AgreementEnvelopeView = {
  id: string;
  title: string;
  status: string;
  completedAt: string | null;
  deliveryMethod: string;
  signers: { id: string; name: string; status: string; viewedAt: Date | null; linkAvailable: boolean }[];
  /** What "Prepare for signing" puts right: "link" when the agreement knows no live envelope with its letter, so signing this one would not activate it; "signers" when it is a draft that nobody signs yet. */
  repair: "link" | "signers" | null;
  /** The mail trail, so the card can tell who no email reached. */
  events: ({ action: string; recipientId: string | null } & ReturnType<typeof eventMailOutcome>)[];
};

// The newest live envelope that carries the agreement's letter, with its signers. Null when none has been prepared, and null
// without e-signing read (the envelope title, status and signer names are e-signing data, not billing data).
export async function loadAgreementEnvelope(ctx: Ctx, generatedDocumentId: string): Promise<AgreementEnvelopeView | null> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return null;
  const scoped = getScopedDb(ctx);
  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId, envelope: { deletedAt: null } },
    select: { envelopeId: true },
  });
  if (documents.length === 0) return null;
  const envelopes = await scoped.esigningEnvelope.findMany({
    where: { id: { in: documents.map((doc) => doc.envelopeId) } },
    select: { id: true, title: true, status: true, deliveryMethod: true, expiresAt: true, completedAt: true, createdAt: true },
  });
  const envelope = envelopes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  if (!envelope) return null;
  const status = effectiveEnvelopeStatus(envelope, new Date());
  const agreement = ["DRAFT", "SENT", "IN_PROGRESS"].includes(status) ? await scoped.serviceAgreement.findFirst({ where: { generatedDocumentId, status: "DRAFT" }, select: { signingEnvelopeId: true } }) : null;
  const isKnown = !agreement || agreement.signingEnvelopeId === envelope.id || (agreement.signingEnvelopeId !== null && (await scoped.esigningEnvelopeDocument.count({ where: { envelopeId: agreement.signingEnvelopeId, generatedDocumentId, envelope: liveAgreementEnvelopeWhere() } })) > 0);
  const repair = !isKnown ? "link" : agreement && (await draftsWithoutSigners(scoped, [envelope.id])).length > 0 ? "signers" : null;
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, removedAt: null, type: "SIGNER" },
    select: { id: true, name: true, status: true, viewedAt: true, accessTokenEncrypted: true },
    orderBy: [{ signingOrder: "asc" }, { id: "asc" }],
  });
  const events = await scoped.esigningEnvelopeEvent.findMany({
    where: { envelopeId: envelope.id },
    orderBy: { createdAt: "asc" },
    select: { action: true, recipientId: true, metadata: true },
  });
  return {
    id: envelope.id,
    title: envelope.title,
    status,
    repair,
    completedAt: envelope.completedAt?.toISOString() ?? null,
    deliveryMethod: envelope.deliveryMethod,
    // Only whether a link exists leaves the server, never the stored token.
    signers: signers.map(({ accessTokenEncrypted, ...signer }) => ({ ...signer, linkAvailable: accessTokenEncrypted !== null })),
    events: events.map((event) => ({ action: event.action, recipientId: event.recipientId, ...eventMailOutcome(event.metadata) })),
  };
}
