// Whether an email with the signing link is known to have reached the signer's current address, from their own events, oldest
// first. A correction of the address starts over. A mail that failed, stayed in the outbox or may only have been sent does
// not count: a repeated invitation does no harm, but a "reminder" must never be someone's first email. A "sent" event that
// names no mail is the invitation; it counts unless a failure or doubt about the invitation follows it. One written while the
// email was still to go out ({ mailDue: true }) counts only once the email is recorded.
export function emailHasReached(events: readonly { action: string; metadata: unknown }[]): boolean {
  let invited = false;
  let later = false;
  for (const event of events) {
    const meta = (event.metadata ?? {}) as { change?: unknown; mail?: unknown; mailOff?: unknown; maybeSent?: unknown; emailed?: unknown; shared?: unknown; mailDue?: unknown };
    if (event.action === "CORRECTED" && meta.change === "email") {
      invited = false;
      later = false;
    } else if (event.action === "SENT" && !meta.mail && !meta.shared) {
      invited = !meta.mailDue;
    } else if ((event.action === "EMAIL_FAILED" || event.action === "EMAIL_SENT") && meta.mail === "invite") {
      invited = event.action === "EMAIL_SENT" && !meta.maybeSent;
    } else if (event.action === "LINK_RESENT") {
      if (meta.emailed === true && !meta.maybeSent) later = true;
    } else if (event.action === "MANUAL_REMINDER_SENT" || event.action === "REMINDER_SENT" || event.action === "EXPIRY_REMINDER_SENT") {
      if (!meta.mailOff && !meta.maybeSent && meta.emailed !== false) later = true;
    }
  }
  return invited || later;
}
