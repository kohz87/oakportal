import { formatRelativeDateTime } from "@/lib/time/format";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";
import { communicationFrom } from "./communication-from";

export interface CommunicationSource {
  id: string;
  companyId: string;
  channel: string;
  direction: string;
  subject: string | null;
  body: string;
  sentAt: Date | null;
  createdAt: Date;
  fromUserId?: string | null;
  /** The sender address, when the email has one. */
  fromEmail?: string | null;
}

export interface CommunicationRow {
  id: string;
  companyId: string;
  companyName: string;
  when: string;
  channel: string;
  direction: string;
  outbound: boolean;
  /** Who sent it: the staff member for an outbound message (never an address typed on the entry), the sender address for an inbound one when it has one, otherwise the client side. */
  from: string;
  subject: string | null;
  summary: string;
}

const SUMMARY_LENGTH = 140;


// Turns logged communications into display rows. Dates are shown in Asia/Singapore.
export function toCommunicationRows(
  items: readonly CommunicationSource[],
  companyNames: ReadonlyMap<string, string>,
  senderNames: ReadonlyMap<string, string> = new Map(),
): CommunicationRow[] {
  return items.map((item) => {
    const text = item.body.replace(/\s+/g, " ").trim();
    return {
      id: item.id,
      companyId: item.companyId,
      companyName: companyNames.get(item.companyId) ?? "Unknown company",
      when: formatRelativeDateTime(item.sentAt ?? item.createdAt),
      channel: channelLabel(item.channel),
      direction: directionLabel(item.direction),
      outbound: item.direction === "OUTBOUND",
      from: communicationFrom(item, senderNames),
      subject: item.subject,
      summary: text.length > SUMMARY_LENGTH ? text.slice(0, SUMMARY_LENGTH - 1) + "…" : text,
    };
  });
}
