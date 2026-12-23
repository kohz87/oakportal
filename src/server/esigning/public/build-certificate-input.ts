import type { CompletionBundle } from "./load-completion-bundle";
import { wasNotEmailed } from "./was-not-emailed";
import { eventMailOutcome } from "../event-mail-outcome";
import { SENT_CHANGE_LABELS } from "../sent-changes";
import { isUnnamedCc } from "../unnamed-cc";
import { restrictedDocumentLabel } from "./restricted-document-label";
import { eventChange } from "../event-change";
import { certificateEventLabel } from "./certificate-event-label";
import { isSharedLink } from "./is-shared-link";
import { certificateAccess } from "./certificate-access";
import { signingAccess } from "../signing-access";
import { collapseCertificateEvents } from "./collapse-certificate-events";
import { isDraftEdit } from "./is-draft-edit";
import type { CertificateInput } from "./build-certificate-pdf";

// Events staff start: their IP is the staff member's, and the named signer is who it was done to. Every action written through
// writeEnvelopeEvent (staff) is listed; the signer's own actions go through writeSigningEvent (consent, sign, decline, access
// code, lock, PDF failure) and the system's (automatic reminder, expiry, completion, and the SENT that activates the next
// signer in a sequence) carry no IP.
const STAFF_ACTIONS = new Set(["CREATED", "SENT", "CORRECTED", "MANUAL_REMINDER_SENT", "LINK_RESENT", "VOIDED"]);
// Events done to a signer without them acting: "to <signer>" even though no address is shown.
const TO_SIGNER_ACTIONS = new Set(["REMINDER_SENT", "EXPIRY_REMINDER_SENT"]);

export interface DocumentFingerprint {
  documentId: string;
  signedSha256: string;
}

// Turns the completed bundle into the certificate's content. Full emails appear here (the certificate goes to everyone
// who gets the completion mail).
export function buildCertificateInput(
  bundle: CompletionBundle,
  fingerprints: DocumentFingerprint[],
  completedAt: Date,
  verifyUrl: string | null = null,
  firmName: string | null = null,
): CertificateInput {
  const env = bundle.envelope;
  // A resend row from before metadata was written: not emailed when the envelope is share-link or the signer has no email.
  // (Uses the signer's current email; an email fix cannot add one to a signer who had none when sent by email.)
  const notEmailedByDefault = (id: string | null) =>
    env.deliveryMethod !== "EMAIL" || !bundle.recipients.find((r) => r.id === id)?.email;
  // Edits before the first send are the envelope being built; "Corrected" is for a change after it was sent.
  const sentTimes = bundle.events.filter((e) => e.action === "SENT").map((e) => e.createdAt);
  const firstSentAt = sentTimes.length ? new Date(Math.min(...sentTimes.map((d) => d.getTime()))) : null;
  // Signers whose mail of one kind failed or only reached the local outbox: the "sent" line for that mail says the link was created.
  const notMailed = new Set(
    bundle.events.filter((e) => e.action === "EMAIL_FAILED").map((e) => e.recipientId + "|" + eventMailOutcome(e.metadata).mail),
  );
  // Signers whose invitation is recorded as gone out: where it was due and is not, the "sent" line says the same.
  const invited = new Set(bundle.events.filter((e) => e.action === "EMAIL_SENT" && eventMailOutcome(e.metadata).mail === "invite").map((e) => e.recipientId));
  // A CC person added by address only is shown as "CC", never as the part of the address before "@". An audit line has no
  // email beside it, so it carries the address: two such people stay apart, also when corrections are folded.
  const recipientName = (id: string | null) => {
    const found = bundle.recipients.find((r) => r.id === id);
    return found ? (isUnnamedCc(found) ? "CC (" + found.email + ")" : found.name) : null;
  };
  return {
    title: env.title,
    certificateId: env.certificateId,
    completedAt,
    verifyUrl,
    firmName,
    companyName: bundle.companyName,
    // The one certificate goes to everyone who gets the completion mail, so a signers-only document is listed by a neutral label and its hashes; the
    // signers of that document can match it by hash and page count, and staff see the real name in the portal.
    documents: bundle.documents.map((d, index) => ({
      fileName:
        d.visibility === "SIGNERS_ONLY"
          ? restrictedDocumentLabel(bundle.documents.slice(0, index).filter((o) => o.visibility === "SIGNERS_ONLY").length + 1)
          : d.fileName,
      pageCount: d.pageCount,
      originalSha256: d.originalHash,
      signedSha256:
        fingerprints.find((f) => f.documentId === d.id)?.signedSha256 ?? "",
    })),
    signers: bundle.recipients
      .filter((r) => r.removedAt === null)
      .map((r) => ({
        name: isUnnamedCc(r) ? "CC" : r.name,
        role: isUnnamedCc(r) ? null : r.role,
        email: r.email,
        type: r.type,
        ...certificateAccess(bundle.events, r.id, r.requiresAccessCode),
        viewedAt: r.viewedAt,
        consentedAt: r.consentedAt,
        signedAt: r.signedAt,
        signatureId: r.signatureId,
        ip: r.signedIp ?? r.consentIp,
        userAgent: r.signedUserAgent ?? r.consentUserAgent,
        consentIp: r.consentIp,
        consentUserAgent: r.consentUserAgent,
        color: r.colorTag,
      })),
    // The envelope-level "sent" event repeats the per-signer ones, so it is left out when signers have their own.
    events: collapseCertificateEvents(
      bundle.events
        .filter(
          (e) =>
            !(
              e.action === "SENT" &&
              !e.recipientId &&
              bundle.events.some((o) => o.action === "SENT" && o.recipientId)
            ),
        )
        // Mail that failed or may have been sent is for staff, on the envelope page; it proves nothing about the signing.
        .filter((e) => e.action !== "EMAIL_SENT" && e.action !== "EMAIL_FAILED")
        // So is a failed attempt at making the files: it is our own trouble, not part of the signing.
        .filter((e) => e.action !== "PDF_GENERATION_FAILED")
        // A resend that only handed the link to staff sent nothing, so the certificate does not mention it.
        .filter((e) => !(e.action === "LINK_RESENT" && wasNotEmailed(e.metadata, notEmailedByDefault(e.recipientId))))
        // Nor a reminder written while email is not set up here ({ emailed: false }): it was not sent.
        .filter((e) => !((e.action === "REMINDER_SENT" || e.action === "EXPIRY_REMINDER_SENT") && wasNotEmailed(e.metadata)))
        // A link staff share was only made: the event says so ({ shared: true }); older events do not, and keep their wording.
        .map((e) => ({ e, linkOnly: e.action === "SENT" && (isSharedLink(e.metadata) || (eventMailOutcome(e.metadata).mailDue && !invited.has(e.recipientId)) || notMailed.has(e.recipientId + "|" + (eventMailOutcome(e.metadata).mail ?? "invite"))) }))
        .map(({ e, linkOnly }) => ({
          at: e.createdAt,
          label: linkOnly ? "Signing link created" : certificateEventLabel(e.action, eventChange(e.metadata), isDraftEdit(e.action, eventChange(e.metadata), e.createdAt, firstSentAt), eventMailOutcome(e.metadata).invitation, signingAccess(e.metadata)),
          linkOnly,
          who: recipientName(e.recipientId),
          ip: e.ipAddress,
          staff: STAFF_ACTIONS.has(e.action),
          to: TO_SIGNER_ACTIONS.has(e.action),
          // Every correction folds; a change made after sending (unlock, email fix, expiry, reminders) is its own line.
          correction: e.action === "CORRECTED" && !SENT_CHANGE_LABELS[eventChange(e.metadata) ?? ""],
          draft: isDraftEdit(e.action, eventChange(e.metadata), e.createdAt, firstSentAt),
          actor: e.actorUserId,
        })),
    ),
  };
}
