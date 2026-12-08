import type { CommunicationSource } from "./to-communication-rows";

// Who sent a logged communication: the staff member for an outbound message (never an address typed on the entry), the sender
// address for an inbound one when it has one, otherwise the client side.
export function communicationFrom(item: CommunicationSource, senderNames: ReadonlyMap<string, string>): string {
  const staff = item.fromUserId ? senderNames.get(item.fromUserId) : undefined;
  // An email read from the shared mailbox has no staff member; the mailbox address it was sent from is the sender.
  if (item.direction === "OUTBOUND") return staff ?? (item.externalMessageId ? item.fromEmail : null) ?? "Oaktree";
  return item.fromEmail || staff || "Client";
}
