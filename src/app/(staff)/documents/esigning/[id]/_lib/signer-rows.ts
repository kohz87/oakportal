import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { SIGNED_SIGNER_STATUSES } from "@/server/esigning/public/signed-signer-statuses";
import { signersAhead } from "@/server/esigning/signers-ahead";
import type { SignerActionsProps } from "../_components/SignerActions";
import type { EnvelopeView } from "./envelope-types";
import { mailProblemIds } from "./mail-problem-ids";
import { notEmailedIds } from "./not-emailed-ids";
import { recipientDetailText } from "./recipient-detail-text";
import { signerStatusKey } from "./signer-status-key";
import { signingLinkRowState } from "./signing-link-row-state";
import { stoppedSignerText } from "./stopped-signer-text";
import { unavailableLinkNote } from "./unavailable-link-note";
import { withoutEmailIds } from "./without-email-ids";

export interface SignerRowData {
  id: string;
  name: string;
  role: string;
  /** What is holding this signer up, or how the envelope left them; null when the columns say it all. */
  note: string | null;
  declined: boolean;
  email: string;
  status: string;
  viewed: string | null;
  signed: string | null;
  /** The ID of their signature; null before they sign, and for a signature made before there were IDs. */
  signatureId: string | null;
  actions: Omit<SignerActionsProps, "envelopeId" | "deliveryMethod">;
  /** A waiting signer with a stored link, so "Copy all links" has something to copy. */
  copyable: boolean;
}

const GROUP_RANK: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

// The signers of an envelope as table rows, in signing order, without the CC people (copyRows). Pure.
export function signerRows(envelope: EnvelopeView, sendsBy: string): SignerRowData[] {
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER");
  const rank = (recipient: (typeof signers)[number]) =>
    envelope.signingOrder === "SEQUENTIAL" ? (recipient.signingOrder ?? 0) : envelope.signingOrder === "MIXED" ? (GROUP_RANK[recipient.signingGroup ?? "A"] ?? 0) : 0;
  const live = envelope.status === "SENT" || envelope.status === "IN_PROGRESS";
  const notEmailed = new Set([...notEmailedIds(envelope.events, true), ...withoutEmailIds(envelope, sendsBy !== envelope.deliveryMethod)]);
  const problems = mailProblemIds(envelope.events);
  const neverSent = notEmailedIds(envelope.events);
  return [...signers]
    .sort((a, b) => rank(a) - rank(b))
    .map((recipient) => {
      const stopped = stoppedSignerText(recipient.status, envelope.status);
      const link = signingLinkRowState(recipient, envelope.recipients, envelope.signingOrder);
      const detail = stopped ?? recipientDetailText(recipient, envelope.recipients, envelope.signingOrder);
      const extra = live ? unavailableLinkNote(link, detail) : null;
      const waiting = recipient.status === "NOTIFIED" || recipient.status === "VIEWED";
      return {
        id: recipient.id,
        name: recipient.name,
        role: recipient.role ?? "Signer",
        note: [detail, extra].filter(Boolean).join(" · ") || null,
        declined: recipient.status === "DECLINED",
        email: recipient.email ?? "No email address",
        status: stopped !== null && envelope.status !== "DECLINED" ? envelope.status : signerStatusKey(recipient, envelope, notEmailed),
        viewed: recipient.viewedAt ? formatDateTimeSgt(recipient.viewedAt) : null,
        signed: recipient.signedAt ? formatDateTimeSgt(recipient.signedAt) : null,
        signatureId: recipient.signatureId,
        actions: {
          signer: {
            id: recipient.id,
            name: recipient.name,
            email: recipient.email,
            // A signer who has signed stays unlockable while their files are reachable.
            locked: recipient.accessCodeLocked && (recipient.status !== "SIGNED" || SIGNED_SIGNER_STATUSES.includes(envelope.status)),
            remindAfter: recipient.nextReminderAt ? formatDateTimeSgt(recipient.nextReminderAt) : null,
          },
          row: link,
          emails: sendsBy === "EMAIL" && Boolean(recipient.email),
          waiting,
          turnHeld: signersAhead(recipient, envelope.recipients, envelope.signingOrder).length > 0,
          mailProblem: problems.failed.has(recipient.id) || problems.maybeSent.has(recipient.id) || (neverSent.has(recipient.id) && !recipient.viewedAt),
        },
        copyable: waiting && recipient.linkAvailable,
      };
    });
}
