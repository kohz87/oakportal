export type MailKind = "invite" | "reminder" | "resend" | "decline" | "completion" | "completion-no-links";

const MAIL_KINDS: readonly string[] = ["invite", "reminder", "resend", "decline", "completion", "completion-no-links"];

// Reads the mail fields a signing event may carry in its metadata. mail is the kind of mail, when it is one we know.
// maybeSent is true only for a mail that may have gone out even though it reported a failure. outbox (a completion copy kept in
// the local outbox, not sent) and to (the address of a copy that is no recipient) are there only when the event recorded them.
// notEmailed is set only by { mailOff: true }: email is not set up here, so the mail reached the local outbox alone. An older
// { emailed: false } row (a link handed to staff) does not say that, so it does not set it. invitation is set when a reminder
// or resend in fact sent the invitation or "your turn" ({ sentAs }).
export function eventMailOutcome(metadata: unknown): { mail: MailKind | null; maybeSent: boolean; outbox?: true; to?: string; notEmailed?: true; invitation?: true } {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return { mail: null, maybeSent: false };
  const record = metadata as Record<string, unknown>;
  const mail = typeof record.mail === "string" && MAIL_KINDS.includes(record.mail) ? (record.mail as MailKind) : null;
  return {
    mail,
    maybeSent: record.maybeSent === true,
    ...(record.outbox === true ? { outbox: true as const } : {}),
    ...(typeof record.to === "string" ? { to: record.to } : {}),
    ...(record.mailOff === true ? { notEmailed: true as const } : {}),
    ...(record.sentAs === "invitation" || record.sentAs === "your-turn" ? { invitation: true as const } : {}),
  };
}
