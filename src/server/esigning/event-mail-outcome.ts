export type MailKind = "invite" | "reminder" | "resend" | "decline" | "completion" | "completion-no-links";

const MAIL_KINDS: readonly string[] = ["invite", "reminder", "resend", "decline", "completion", "completion-no-links"];

// Reads the mail fields a signing event may carry in its metadata. mail is the kind of mail, when it is one we know
// ("completion-no-links" is only on older rows). maybeSent is true only for a mail that may have gone out even though it
// reported a failure. notEmailed: email is not set up here, so the mail reached the local outbox alone ({ mailOff: true },
// or { outbox: true } on an older completion row). An older { emailed: false } row (a link handed to staff) does not say
// that, so it does not set it. to (the address of a copy that is no recipient) and noLinks (a completion mail with no
// download links) and noSender (a decline notice or completion copy with nobody to tell), senderUnknown (a completion copy whose sender could not be looked up) are there only when the event recorded them.
// handedOver is { emailed: false } without mail off: on a LINK_RESENT row, the link was given to staff. invitation is set when a reminder or resend in fact sent
// the invitation or "your turn" ({ sentAs }). mailDue is on the "sent" event of a signer whose email was still to go out when it was written.
export function eventMailOutcome(metadata: unknown): { mail: MailKind | null; maybeSent: boolean; to?: string; notEmailed?: true; noLinks?: true; noSender?: true; senderUnknown?: true; handedOver?: true; invitation?: true; mailDue?: true } {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return { mail: null, maybeSent: false };
  const record = metadata as Record<string, unknown>;
  const mail = typeof record.mail === "string" && MAIL_KINDS.includes(record.mail) ? (record.mail as MailKind) : null;
  return {
    mail,
    maybeSent: record.maybeSent === true,
    ...(typeof record.to === "string" ? { to: record.to } : {}),
    ...(record.mailOff === true || record.outbox === true ? { notEmailed: true as const } : {}),
    ...(record.noLinks === true ? { noLinks: true as const } : {}),
    ...(record.noSender === true ? { noSender: true as const } : {}),
    ...(record.senderUnknown === true ? { senderUnknown: true as const } : {}),
    ...(record.emailed === false && record.mailOff !== true ? { handedOver: true as const } : {}),
    ...(record.sentAs === "invitation" || record.sentAs === "your-turn" ? { invitation: true as const } : {}),
    ...(record.mailDue === true ? { mailDue: true as const } : {}),
  };
}
