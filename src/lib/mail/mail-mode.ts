export type MailMode = "outbox" | "smtp";

// MAIL_MODE: "outbox" (default) stores mail under storage/outbox; "smtp" sends through the SMTP connector.
export function getMailMode(): MailMode {
  const raw = (process.env.MAIL_MODE || "outbox").trim().toLowerCase();
  if (raw === "outbox" || raw === "smtp") return raw;
  throw new Error('MAIL_MODE must be "outbox" or "smtp", not "' + raw + '".');
}
