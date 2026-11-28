export type MailStatus = "outbox" | "smtp" | "invalid";

// What MAIL_MODE is set to, for a status notice. Unlike getMailMode it never throws.
export function readMailStatus(): MailStatus {
  const raw = (process.env.MAIL_MODE || "outbox").trim().toLowerCase();
  return raw === "outbox" || raw === "smtp" ? raw : "invalid";
}
