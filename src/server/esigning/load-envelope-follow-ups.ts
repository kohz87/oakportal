import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { getScopedDb } from "@/lib/db/scoped";
import type { EnvelopeEventDates } from "./envelope-event-dates";
import { envelopeNextReminder } from "./envelope-next-reminder";
import { envelopeStageDate, type StageKind } from "./envelope-stage-date";
import { eventChange } from "./event-change";
import { eventMailOutcome, type MailKind } from "./event-mail-outcome";
import type { ListedDocument } from "./load-envelope-document-list";
import { loadUnsentReminderRecipients } from "./load-unsent-reminder-recipients";
import { loadReminderHistory } from "./public/load-reminder-history";

export interface EnvelopeFollowUp {
  signingOrder: string;
  signers: { name: string; status: string; step: number | null }[];
  // shared: staff share the links, or no email took the one just made. The mail fields are those of the latest event (see event-mail-outcome).
  lastActivity: { action: string; change: string | null; name: string | null; at: Date; shared?: boolean; mail?: MailKind | null; maybeSent?: boolean; notEmailed?: boolean; handedOver?: boolean; invitation?: boolean } | null;
  /** The date the list shows as Sent, Completed, Voided and so on. */
  stage: { kind: StageKind; at: Date } | null;
  expiresAt: Date | null;
  /** When the daily job will next mail a signer, or null when no reminder is coming. */
  nextReminderAt: Date | null;
  /** The envelope is open and a signer is still to sign, so someone can be chased: by email or with their link. */
  canRemind: boolean;
  documents: ListedDocument[];
}

export interface FollowUpEnvelope {
  id: string;
  /** The effective status: a lapsed envelope is already EXPIRED. */
  status: string;
  signingOrder: string;
  deliveryMethod: string;
  expiresAt: Date | null;
  completedAt: Date | null;
  voidedAt: Date | null;
  reminderFrequencyDays: number | null;
  reminderMaxCount: number | null;
  expiryWarningDays: number | null;
}

export interface FollowUpContext {
  now: Date;
  documents: ReadonlyMap<string, ListedDocument[]>;
  dates: ReadonlyMap<string, EnvelopeEventDates>;
  linksAvailable: boolean;
  /** Email is not set up: nothing reaches a signer, and the job records reminders without sending them. */
  mailOff: boolean;
}

// Statuses an envelope is open in: its signers can still act.
const OPEN_STATUSES = ["SENT", "IN_PROGRESS"];

// Who signs each listed envelope, its latest activity and its reminders. One query per kind of data for the whole page, no
// nested selects. Names are masked for display; a signer's link token is only read as "there is one", never returned.
export async function loadEnvelopeFollowUps(
  scoped: ReturnType<typeof getScopedDb>,
  envelopes: readonly FollowUpEnvelope[],
  context: FollowUpContext,
): Promise<Map<string, EnvelopeFollowUp>> {
  const ids = envelopes.map((envelope) => envelope.id);
  const result = new Map<string, EnvelopeFollowUp>();
  if (ids.length === 0) return result;
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: { in: ids }, type: "SIGNER", removedAt: null },
    orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, envelopeId: true, name: true, status: true, signingOrder: true, signingGroup: true, email: true, lastReminderAt: true, updatedAt: true, accessTokenEncrypted: true },
  });
  // The newest event per envelope: distinct keeps the first row of each envelope in this order.
  const events = await scoped.esigningEnvelopeEvent.findMany({
    where: { envelopeId: { in: ids } },
    orderBy: [{ envelopeId: "asc" }, { createdAt: "desc" }, { id: "desc" }],
    distinct: ["envelopeId"],
    select: { envelopeId: true, action: true, metadata: true, recipientId: true, createdAt: true },
  });
  // Only these can have an automatic reminder coming, so only their past reminders are read.
  const reminding = envelopes.filter(
    (envelope) => envelope.deliveryMethod === "EMAIL" && OPEN_STATUSES.includes(envelope.status) && (envelope.reminderFrequencyDays || envelope.expiryWarningDays),
  );
  const history = await loadReminderHistory(scoped, reminding.map((envelope) => envelope.id));
  // With email not set up, an unlimited schedule stops after one unsent reminder.
  const unsentOnce = await loadUnsentReminderRecipients(
    scoped,
    context.mailOff ? reminding.filter((envelope) => envelope.reminderFrequencyDays && !envelope.reminderMaxCount).map((envelope) => envelope.id) : [],
  );
  // Recipients that are not in the signer list (CC, removed) have no name here, so their activity shows none.
  const nameById = new Map(recipients.map((recipient) => [recipient.id, maskIdText(recipient.name)]));
  const latestByEnvelope = new Map(events.map((event) => [event.envelopeId, event]));
  for (const envelope of envelopes) {
    const signers = recipients.filter((recipient) => recipient.envelopeId === envelope.id);
    const latest = latestByEnvelope.get(envelope.id);
    const mail = latest ? eventMailOutcome(latest.metadata) : null;
    // A link was made and no email took it: email is not set up, or the signer has no address, which only passes where it is not.
    const isUnsent = latest?.action === "SENT" && (context.mailOff || signers.some((signer) => signer.id === latest.recipientId && !signer.email));
    result.set(envelope.id, {
      signingOrder: envelope.signingOrder,
      signers: signers.map((signer) => ({ name: maskIdText(signer.name), status: signer.status, step: signer.signingOrder })),
      lastActivity: latest
        ? {
            action: latest.action,
            change: eventChange(latest.metadata),
            name: latest.recipientId ? (nameById.get(latest.recipientId) ?? null) : null,
            at: latest.createdAt,
            ...(envelope.deliveryMethod === "SHARE_LINK" || isUnsent ? { shared: true } : {}),
            ...(mail?.mail ? { mail: mail.mail } : {}),
            ...(mail?.maybeSent ? { maybeSent: true } : {}),
            ...(mail?.notEmailed ? { notEmailed: true } : {}),
            ...(mail?.handedOver ? { handedOver: true } : {}),
            ...(mail?.invitation ? { invitation: true } : {}),
          }
        : null,
      stage: envelopeStageDate(envelope, context.dates.get(envelope.id) ?? { sentAt: null, declinedAt: null }),
      expiresAt: envelope.expiresAt,
      nextReminderAt: envelopeNextReminder({
        now: context.now,
        envelope,
        signers: signers.map((signer) => ({ ...signer, hasLink: Boolean(signer.accessTokenEncrypted) })),
        history,
        unsentOnce,
        linksAvailable: context.linksAvailable,
      }),
      canRemind: OPEN_STATUSES.includes(envelope.status) && signers.some((signer) => signer.status === "NOTIFIED" || signer.status === "VIEWED"),
      documents: context.documents.get(envelope.id) ?? [],
    });
  }
  return result;
}
