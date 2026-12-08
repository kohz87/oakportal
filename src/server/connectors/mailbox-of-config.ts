// The shared mailbox address saved in a connector's settings, trimmed and lower case; empty when there is none.
export function mailboxOfConfig(config: Record<string, unknown>): string {
  return typeof config.mailbox === "string" ? config.mailbox.trim().toLowerCase() : "";
}
