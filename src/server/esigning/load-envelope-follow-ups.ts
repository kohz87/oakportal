import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { getScopedDb } from "@/lib/db/scoped";
import { eventChange } from "./event-change";
import { eventMailOutcome, type MailKind } from "./event-mail-outcome";
import { nextSigners, type NextSigners } from "./next-signers";

export interface EnvelopeFollowUp {
  signerNames: string[];
  next: NextSigners | null;
  // shared: staff share the links. The mail fields are those of the latest event (see event-mail-outcome).
  lastActivity: { action: string; change: string | null; name: string | null; at: Date; shared?: boolean; mail?: MailKind | null; maybeSent?: boolean; notEmailed?: boolean; handedOver?: boolean; invitation?: boolean } | null;
}

// Statuses an envelope is open in: its signers can still act, so it has a next signer and a latest event worth showing.
const OPEN_STATUSES = ["SENT", "IN_PROGRESS"];

// Who each envelope is with, and its latest activity. Two scoped queries, no nested selects. Only the open envelopes get
// next signers and activity; every envelope gets its signer names. Names are masked for display.
export async function loadEnvelopeFollowUps(
  scoped: ReturnType<typeof getScopedDb>,
  envelopes: readonly { id: string; status: string; signingOrder: string; deliveryMethod?: string }[],
): Promise<Map<string, EnvelopeFollowUp>> {
  const ids = envelopes.map((envelope) => envelope.id);
  const result = new Map<string, EnvelopeFollowUp>();
  if (ids.length === 0) return result;
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: { in: ids }, type: "SIGNER", removedAt: null },
    orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, envelopeId: true, name: true, status: true, signingOrder: true },
  });
  const openIds = envelopes.filter((envelope) => OPEN_STATUSES.includes(envelope.status)).map((envelope) => envelope.id);
  // The newest event per open envelope: distinct keeps the first row of each envelope in this order.
  const events =
    openIds.length > 0
      ? await scoped.esigningEnvelopeEvent.findMany({
          where: { envelopeId: { in: openIds } },
          orderBy: [{ envelopeId: "asc" }, { createdAt: "desc" }, { id: "desc" }],
          distinct: ["envelopeId"],
          select: { envelopeId: true, action: true, metadata: true, recipientId: true, createdAt: true },
        })
      : [];
  // Recipients that are not in the signer list (CC, removed) have no name here, so their activity shows none.
  const nameById = new Map(recipients.map((recipient) => [recipient.id, maskIdText(recipient.name)]));
  const latestByEnvelope = new Map(events.map((event) => [event.envelopeId, event]));
  for (const envelope of envelopes) {
    const signers = recipients.filter((recipient) => recipient.envelopeId === envelope.id);
    const isOpen = OPEN_STATUSES.includes(envelope.status);
    const latest = isOpen ? latestByEnvelope.get(envelope.id) : undefined;
    const mail = latest ? eventMailOutcome(latest.metadata) : null;
    result.set(envelope.id, {
      signerNames: signers.map((signer) => maskIdText(signer.name)),
      next: isOpen ? nextSigners(envelope.signingOrder, signers) : null,
      lastActivity: latest
        ? {
            action: latest.action,
            change: eventChange(latest.metadata),
            name: latest.recipientId ? (nameById.get(latest.recipientId) ?? null) : null,
            at: latest.createdAt,
            ...(envelope.deliveryMethod === "SHARE_LINK" ? { shared: true } : {}),
            ...(mail?.mail ? { mail: mail.mail } : {}),
            ...(mail?.maybeSent ? { maybeSent: true } : {}),
            ...(mail?.notEmailed ? { notEmailed: true } : {}),
            ...(mail?.handedOver ? { handedOver: true } : {}),
            ...(mail?.invitation ? { invitation: true } : {}),
          }
        : null,
    });
  }
  return result;
}
