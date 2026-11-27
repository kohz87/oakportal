import type { CompletionBundle } from "./load-completion-bundle";
import { wasNotEmailed } from "./was-not-emailed";
import { eventChange } from "../event-change";
import { certificateEventLabel } from "./certificate-event-label";
import { accessModeLabel } from "./access-mode-label";
import { collapseCertificateEvents } from "./collapse-certificate-events";
import type { CertificateInput } from "./build-certificate-pdf";

// Events staff start: their IP is the staff member's, and the named signer is who it was done to.
const STAFF_ACTIONS = new Set(["CORRECTED", "MANUAL_REMINDER_SENT", "LINK_RESENT"]);

export interface DocumentFingerprint {
  documentId: string;
  signedSha256: string;
}

// Turns the completed bundle into the certificate's content. Full emails appear here (the certificate is for the signers).
export function buildCertificateInput(
  bundle: CompletionBundle,
  fingerprints: DocumentFingerprint[],
  completedAt: Date,
): CertificateInput {
  const env = bundle.envelope;
  const recipientName = (id: string | null) =>
    bundle.recipients.find((r) => r.id === id)?.name ?? null;
  return {
    title: env.title,
    certificateId: env.certificateId,
    completedAt,
    companyName: bundle.companyName,
    documents: bundle.documents.map((d) => ({
      fileName: d.fileName,
      pageCount: d.pageCount,
      originalSha256: d.originalHash,
      signedSha256:
        fingerprints.find((f) => f.documentId === d.id)?.signedSha256 ?? "",
    })),
    signers: bundle.recipients
      .filter((r) => r.removedAt === null)
      .map((r) => ({
        name: r.name,
        role: r.role,
        email: r.email,
        type: r.type,
        accessLabel: accessModeLabel(r.requiresAccessCode),
        viewedAt: r.viewedAt,
        consentedAt: r.consentedAt,
        signedAt: r.signedAt,
        ip: r.signedIp ?? r.consentIp,
        userAgent: r.signedUserAgent ?? r.consentUserAgent,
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
        // A resend that only handed the link to staff sent nothing, so the certificate does not mention it.
        .filter((e) => !(e.action === "LINK_RESENT" && wasNotEmailed(e.metadata)))
        .map((e) => ({
          at: e.createdAt,
          label: certificateEventLabel(e.action, eventChange(e.metadata)),
          who: recipientName(e.recipientId),
          ip: e.ipAddress,
          staff: STAFF_ACTIONS.has(e.action),
          correction: e.action === "CORRECTED" && eventChange(e.metadata) === null,
        })),
    ),
  };
}
