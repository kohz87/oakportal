import type { EnvelopeFollowUp } from "@/server/esigning/load-envelope-follow-ups";
import { eventLabel } from "../[id]/_lib/envelope-event-label";

// Events staff or the system send to a recipient: the name is who it went to, not who did it.
const TO_RECIPIENT = new Set([
  "SENT",
  "REMINDER_SENT",
  "MANUAL_REMINDER_SENT",
  "LINK_RESENT",
  "EXPIRY_REMINDER_SENT",
  "EMAIL_SENT",
  "EMAIL_FAILED",
  "ACCESS_CODE_SENT",
]);

// The latest activity of an envelope in plain words, such as "Viewed by Ken Lim". The list shows it, with the time, as a tooltip.
export function activityText(
  activity: NonNullable<EnvelopeFollowUp["lastActivity"]>,
): string {
  if (activity.notEmailed) {
    return (
      eventLabel(
        activity.action,
        activity.change,
        activity.mail,
        false,
        true,
        activity.invitation,
      ) + (activity.name ? " (" + activity.name + ")" : "")
    );
  }
  const aboutSigner =
    activity.action === "CORRECTED" || activity.action === "ACCESS_CODE_LOCKED";
  const linkWord = TO_RECIPIENT.has(activity.action)
    ? " to "
    : aboutSigner
      ? " for "
      : " by ";
  const created = activity.action === "SENT" && activity.shared;
  const label = created
    ? "Signing link created"
    : eventLabel(
        activity.action,
        activity.change,
        activity.mail,
        activity.maybeSent,
        false,
        activity.invitation,
        false,
        activity,
      );
  const word = created || activity.handedOver ? " for " : linkWord;
  return label + (activity.name ? word + activity.name : "");
}
