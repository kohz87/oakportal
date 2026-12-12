import type { EnvelopeFollowUp } from "@/server/esigning/load-envelope-follow-ups";
import { eventLabel } from "../[id]/_lib/envelope-event-label";
import { agoText } from "./ago-text";
import { nextSignersText } from "./next-signers-text";

// Events staff or the system send to a recipient: the name is who it went to, not who did it.
const TO_RECIPIENT = new Set(["SENT", "REMINDER_SENT", "MANUAL_REMINDER_SENT", "LINK_RESENT", "EXPIRY_REMINDER_SENT", "EMAIL_SENT", "EMAIL_FAILED", "ACCESS_CODE_SENT"]);

// The follow-up lines under an open envelope's title: who is next, the latest activity, and when it was sent.
// Nothing is shown for an envelope that is not open.
export function followUpLines(row: { sentAt: Date | null; followUp?: EnvelopeFollowUp | null }, now: Date): string[] {
  const followUp = row.followUp;
  if (!followUp || (!followUp.next && !followUp.lastActivity)) return [];
  const lines: string[] = [];
  if (followUp.next) lines.push(nextSignersText(followUp.next));
  if (followUp.lastActivity) {
    const activity = followUp.lastActivity;
    const aboutSigner = activity.action === "CORRECTED" || activity.action === "ACCESS_CODE_LOCKED";
    const linkWord = TO_RECIPIENT.has(activity.action) ? " to " : aboutSigner ? " for " : " by ";
    let what: string;
    if (activity.notEmailed) {
      what = eventLabel(activity.action, activity.change, activity.mail, false, true, activity.invitation) + (activity.name ? " (" + activity.name + ")" : "");
    } else {
      const created = activity.action === "SENT" && activity.shared;
      const label = created ? "Signing link created" : eventLabel(activity.action, activity.change, activity.mail, activity.maybeSent, false, activity.invitation, false, activity);
      const word = created || activity.handedOver ? " for " : linkWord;
      what = label + (activity.name ? word + activity.name : "");
    }
    lines.push(what + " · " + agoText(activity.at, now));
  }
  if (row.sentAt) lines.push("Sent " + agoText(row.sentAt, now));
  return lines;
}
