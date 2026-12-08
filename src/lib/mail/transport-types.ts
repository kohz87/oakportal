import type { GraphCredentials } from "@/lib/graph/graph-credentials";

// What the Microsoft 365 connector gives mail: the app registration and the one shared mailbox every mail is sent from.
export interface GraphSendTarget {
  credentials: GraphCredentials;
  mailbox: string;
}

// The same, plus the connector it was read from (the connection test checks that it is the one being tested).
export interface GraphMailSetup extends GraphSendTarget {
  connectorId: string;
}

// How one mail leaves Oakportal. "graph" carries the setup it was chosen with, so the choice is made once per mail.
export type MailTransport = { kind: "outbox" } | { kind: "smtp" } | { kind: "graph"; setup: GraphMailSetup };

export type MailTransportName = MailTransport["kind"];
