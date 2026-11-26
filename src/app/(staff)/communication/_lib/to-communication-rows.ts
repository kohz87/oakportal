import { formatDateTime } from "@/lib/time/format";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";

export interface CommunicationSource {
  id: string;
  companyId: string;
  channel: string;
  direction: string;
  subject: string | null;
  body: string;
  sentAt: Date | null;
  createdAt: Date;
}

export interface CommunicationRow {
  id: string;
  companyId: string;
  companyName: string;
  when: string;
  channel: string;
  direction: string;
  outbound: boolean;
  subject: string | null;
  summary: string;
}

const SUMMARY_LENGTH = 140;

// Turns logged communications into display rows. Dates are shown in Asia/Singapore.
export function toCommunicationRows(
  items: readonly CommunicationSource[],
  companyNames: ReadonlyMap<string, string>,
): CommunicationRow[] {
  return items.map((item) => {
    const text = item.body.replace(/\s+/g, " ").trim();
    return {
      id: item.id,
      companyId: item.companyId,
      companyName: companyNames.get(item.companyId) ?? "Unknown company",
      when: formatDateTime(item.sentAt ?? item.createdAt),
      channel: channelLabel(item.channel),
      direction: directionLabel(item.direction),
      outbound: item.direction === "OUTBOUND",
      subject: item.subject,
      summary: text.length > SUMMARY_LENGTH ? text.slice(0, SUMMARY_LENGTH - 1) + "…" : text,
    };
  });
}
