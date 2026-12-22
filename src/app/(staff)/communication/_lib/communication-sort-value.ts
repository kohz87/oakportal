import { communicationFrom } from "./communication-from";
import type { CommunicationSource } from "./to-communication-rows";

// The columns of the two communication tables that sort them (the table column keys, so also the ?sort= values).
export const COMMUNICATION_SORT_KEYS = ["subject", "companyName", "from", "loggedBy", "when"] as const;

// The value a communication has under a sort key, the same as the table shows: the company by its name, the sender and the person who
// logged it by their names, When by the moment itself (not the words). A missing subject goes last in both directions.
export function communicationSortValue(
  item: Pick<CommunicationSource, "companyId" | "direction" | "subject" | "fromUserId" | "fromEmail" | "externalMessageId" | "sentAt" | "createdAt">,
  key: string,
  companyNames: ReadonlyMap<string, string>,
  senderNames: ReadonlyMap<string, string>,
): unknown {
  if (key === "subject") return item.subject;
  if (key === "companyName") return companyNames.get(item.companyId) ?? "Unknown company";
  if (key === "from") return communicationFrom(item as CommunicationSource, senderNames);
  if (key === "loggedBy") return (item.fromUserId ? senderNames.get(item.fromUserId) : undefined) ?? "Oaktree";
  return (item.sentAt ?? item.createdAt).getTime();
}
