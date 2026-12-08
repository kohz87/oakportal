import type { GraphCredentials } from "@/lib/graph/graph-credentials";

// What one workspace's sync works from: the connector, the shared mailbox and the look-back, read from the Microsoft 365 connector's settings.
export interface MailboxTarget {
  connectorId: string;
  mailbox: string;
  lookbackDays: number;
  credentials: GraphCredentials;
}
