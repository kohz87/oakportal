import { formatRelativeDateTime } from "@/lib/time/format";
import { singaporeLocalMoment } from "@/lib/time/singapore-local-moment";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";
import { isManualCommunication } from "@/server/communication/is-manual-communication";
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
  /** Set for a message that came from a mailbox; a call, meeting or note logged by hand has none. */
  externalMessageId?: string | null;
  /** The "Open in Outlook" address of an email read from the shared mailbox; only those have one. */
  webUrl?: string | null;
}

export interface CommunicationRow {
  id: string;
  companyId: string;
  companyName: string;
  when: string;
  /** When it happened as Singapore wall time, "YYYY-MM-DDTHH:mm", for the edit form's date and time boxes. */
  whenInput: string;
  /** The time as a number, so When sorts by time and not by the words shown. */
  whenMs: number;
  channel: string;
  direction: string;
  outbound: boolean;
  /** Who sent it: the staff member for an outbound message (never an address typed on the entry), the sender address for an inbound one when it has one, otherwise the client side. */
  from: string;
  /** The staff member who logged the entry (for the calls, meetings and notes table). */
  loggedBy: string;
  /** The channel and direction as stored, for the edit form. */
  channelCode: string;
  directionCode: string;
  /** The whole note, for the Open view. */
  body: string;
  /** A call, meeting or note logged by hand, so it can be edited and removed. */
  manual: boolean;
  /** "Edited by Mei Ling Tan, 1 Dec 2026" when the entry was edited, otherwise null. */
  editedBy: string | null;
  subject: string | null;
  summary: string;
  /** The "Open in Outlook" address, or null. Set only for an email read from the shared mailbox. */
  webUrl: string | null;
  /** An email read from the shared mailbox (it has a message id and is not a manual entry), whether or not it has a usable link. */
  fromMailbox: boolean;
}

const SUMMARY_LENGTH = 140;


// Turns logged communications into display rows. Dates are shown in Asia/Singapore.
export function toCommunicationRows(
  items: readonly CommunicationSource[],
  companyNames: ReadonlyMap<string, string>,
  senderNames: ReadonlyMap<string, string> = new Map(),
  edits: ReadonlyMap<string, string> = new Map(),
): CommunicationRow[] {
  return items.map((item) => {
    const text = item.body.replace(/\s+/g, " ").trim();
    return {
      id: item.id,
      companyId: item.companyId,
      companyName: companyNames.get(item.companyId) ?? "Unknown company",
      when: formatRelativeDateTime(item.sentAt ?? item.createdAt),
      whenInput: singaporeLocalMoment(item.sentAt ?? item.createdAt),
      whenMs: (item.sentAt ?? item.createdAt).getTime(),
      channel: channelLabel(item.channel),
      direction: directionLabel(item.direction),
      outbound: item.direction === "OUTBOUND",
      from: communicationFrom(item, senderNames),
      loggedBy: (item.fromUserId ? senderNames.get(item.fromUserId) : undefined) ?? "Oaktree",
      channelCode: item.channel,
      directionCode: item.direction,
      body: item.body,
      manual: isManualCommunication({ channel: item.channel, externalMessageId: item.externalMessageId ?? null }),
      editedBy: edits.get(item.id) ?? null,
      subject: item.subject,
      webUrl: item.webUrl ?? null,
      fromMailbox: item.externalMessageId != null,
      summary: text.length > SUMMARY_LENGTH ? text.slice(0, SUMMARY_LENGTH - 1) + "…" : text,
    };
  });
}
