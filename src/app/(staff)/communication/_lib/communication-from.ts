import type { CommunicationSource } from "./to-communication-rows";

// Who sent a logged communication: the staff member for an outbound message (never an address typed on the entry), the sender
// address for an inbound one when it has one, otherwise the client side.
export function communicationFrom(item: CommunicationSource, senderNames: ReadonlyMap<string, string>): string {
  const staff = item.fromUserId ? senderNames.get(item.fromUserId) : undefined;
  if (item.direction === "OUTBOUND") return staff ?? "Oaktree";
  return item.fromEmail || staff || "Client";
}
