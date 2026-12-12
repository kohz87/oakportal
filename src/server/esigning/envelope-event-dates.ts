export interface EnvelopeEventDates {
  sentAt: Date | null;
  declinedAt: Date | null;
}

// The first SENT and the last DECLINED event of each envelope. The input is in ascending createdAt order. An envelope with
// neither event is absent from the map.
export function envelopeEventDates(
  events: readonly { envelopeId: string; action: string; createdAt: Date }[],
): Map<string, EnvelopeEventDates> {
  const dates = new Map<string, EnvelopeEventDates>();
  for (const event of events) {
    if (event.action !== "SENT" && event.action !== "DECLINED") continue;
    const entry = dates.get(event.envelopeId) ?? {
      sentAt: null,
      declinedAt: null,
    };
    if (event.action === "SENT") entry.sentAt ??= event.createdAt;
    else entry.declinedAt = event.createdAt;
    dates.set(event.envelopeId, entry);
  }
  return dates;
}
