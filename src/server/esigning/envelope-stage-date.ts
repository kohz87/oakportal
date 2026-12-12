export type StageKind =
  "sent" | "completed" | "voided" | "declined" | "expired";

// The date the envelope list shows as "Sent", "Completed", "Voided" and so on: the one that matches the envelope's status.
// A status with no date of its own (draft, or an unknown status) gives null, and a missing date never falls back to another.
export function envelopeStageDate(
  envelope: {
    status: string;
    completedAt: Date | null;
    voidedAt: Date | null;
    expiresAt: Date | null;
  },
  events: { sentAt: Date | null; declinedAt: Date | null },
): { kind: StageKind; at: Date } | null {
  const pick = (
    kind: StageKind,
    at: Date | null,
  ): { kind: StageKind; at: Date } | null => (at ? { kind, at } : null);
  switch (envelope.status) {
    case "SENT":
    case "IN_PROGRESS":
      return pick("sent", events.sentAt);
    case "COMPLETED":
      return pick("completed", envelope.completedAt);
    case "VOIDED":
      return pick("voided", envelope.voidedAt);
    case "DECLINED":
      return pick("declined", events.declinedAt);
    case "EXPIRED":
      return pick("expired", envelope.expiresAt);
    default:
      return null;
  }
}
