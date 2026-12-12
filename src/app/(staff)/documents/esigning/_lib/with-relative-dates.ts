import { daysBetween } from "@/lib/time/days-between";
import { formatDateTime } from "@/lib/time/format-date-time";
import type { StageKind } from "@/server/esigning/envelope-stage-date";
import { shownExpiry } from "@/server/esigning/shown-expiry";
import type { EnvelopeListRow } from "../_components/envelope-list-row";
import { activityText } from "./activity-text";
import { envelopeIdentityLine } from "./envelope-identity-line";
import { envelopeRowAction } from "./envelope-row-action";
import { shortDate } from "./short-date";
import { signingSummary } from "./signing-summary";

type Listed = Omit<EnvelopeListRow, "identity" | "signatures" | "lastActivity" | "nextReminder" | "expiresAt" | "stageAt" | "documents" | "opensWizard" | "action" | "open">;

const STAGE_WORDS: Record<StageKind, string> = { sent: "Sent", completed: "Completed", voided: "Voided", declined: "Declined", expired: "Expired" };

// An open envelope that expires within this many Singapore days is marked as due soon.
const DUE_SOON_DAYS = 3;

// Writes each listed envelope's dates and follow-up as the text the list shows. Call this on the server.
// canEdit is the right to change envelopes; canOpenWizard is that plus what the wizard needs to load.
export function withRelativeDates(rows: Listed[], access: { canEdit: boolean; canOpenWizard: boolean }, now: Date = new Date()): EnvelopeListRow[] {
  return rows.map((row) => {
    const followUp = row.followUp;
    const activity = followUp?.lastActivity;
    const expiresAt = shownExpiry(row.status, followUp?.expiresAt);
    const open = row.status === "SENT" || row.status === "IN_PROGRESS";
    const opensWizard = row.status === "DRAFT" && access.canOpenWizard;
    return {
      ...row,
      identity: envelopeIdentityLine(row),
      signatures: signingSummary(followUp?.signingOrder ?? "PARALLEL", row.status, followUp?.signers ?? []),
      lastActivity: activity ? { date: shortDate(activity.at), title: activityText(activity) + " · " + formatDateTime(activity.at) } : null,
      nextReminder: followUp?.nextReminderAt ? shortDate(followUp.nextReminderAt) : null,
      expiresAt: expiresAt
        ? { text: shortDate(expiresAt), soon: open && expiresAt.getTime() > now.getTime() && daysBetween(now, expiresAt) <= DUE_SOON_DAYS }
        : null,
      stageAt: followUp?.stage ? STAGE_WORDS[followUp.stage.kind] + " " + shortDate(followUp.stage.at) : null,
      documents: followUp?.documents ?? [],
      opensWizard,
      action: envelopeRowAction(row.status, opensWizard, access.canEdit, followUp?.canRemind ?? false),
      open: null,
    };
  });
}
