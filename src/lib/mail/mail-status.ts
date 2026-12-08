// "graph" is never returned here; it is what a notice uses when the workspace sends through Microsoft 365.
export type MailStatus = "outbox" | "smtp" | "graph" | "invalid";

// What MAIL_MODE is set to, for a status notice. It never throws; it ignores the Microsoft 365 connector.
export function readMailStatus(): "outbox" | "smtp" | "invalid" {
  const raw = (process.env.MAIL_MODE || "outbox").trim().toLowerCase();
  return raw === "outbox" || raw === "smtp" ? raw : "invalid";
}
