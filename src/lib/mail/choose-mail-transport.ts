import type { GraphMailSetup, MailTransport } from "./transport-types";

// The one rule for how a mail leaves. MAIL_MODE=outbox set explicitly always wins (tests, demo). Otherwise a Microsoft 365 setup with "Send
// email" on sends through Graph. Otherwise nothing changes: MAIL_MODE=smtp sends by SMTP, and anything else (unset too) is the local outbox.
export function chooseMailTransport(mailModeEnv: string | undefined, graph: GraphMailSetup | null): MailTransport {
  const raw = (mailModeEnv ?? "").trim().toLowerCase();
  if (raw === "outbox") return { kind: "outbox" };
  if (raw !== "" && raw !== "smtp") throw new Error('MAIL_MODE must be "outbox" or "smtp", not "' + raw + '".');
  if (graph) return { kind: "graph", setup: graph };
  return { kind: raw === "smtp" ? "smtp" : "outbox" };
}
