import { describe, expect, it } from "vitest";
import { envelopeStageDate } from "./envelope-stage-date";

const dates = {
  sentAt: new Date("2026-12-01T02:00:00Z"),
  declinedAt: new Date("2026-12-02T02:00:00Z"),
  completedAt: new Date("2026-12-03T02:00:00Z"),
  voidedAt: new Date("2026-12-04T02:00:00Z"),
  expiresAt: new Date("2026-12-05T02:00:00Z"),
};

const envelope = (
  status: string,
  overrides: { voidedAt?: Date | null } = {},
) => ({
  status,
  completedAt: dates.completedAt,
  voidedAt: dates.voidedAt,
  expiresAt: dates.expiresAt,
  ...overrides,
});

describe("envelopeStageDate", () => {
  it("gives the sent date for SENT and IN_PROGRESS", () => {
    expect(
      envelopeStageDate(envelope("SENT"), {
        sentAt: dates.sentAt,
        declinedAt: null,
      }),
    ).toEqual({ kind: "sent", at: dates.sentAt });
    expect(
      envelopeStageDate(envelope("IN_PROGRESS"), {
        sentAt: dates.sentAt,
        declinedAt: null,
      }),
    ).toEqual({ kind: "sent", at: dates.sentAt });
  });

  it("gives its own kind and date for COMPLETED, VOIDED, DECLINED and EXPIRED", () => {
    const events = { sentAt: dates.sentAt, declinedAt: dates.declinedAt };
    expect(envelopeStageDate(envelope("COMPLETED"), events)).toEqual({
      kind: "completed",
      at: dates.completedAt,
    });
    expect(envelopeStageDate(envelope("VOIDED"), events)).toEqual({
      kind: "voided",
      at: dates.voidedAt,
    });
    expect(envelopeStageDate(envelope("DECLINED"), events)).toEqual({
      kind: "declined",
      at: dates.declinedAt,
    });
    expect(envelopeStageDate(envelope("EXPIRED"), events)).toEqual({
      kind: "expired",
      at: dates.expiresAt,
    });
  });

  it("gives null for a draft, even one with a sent date", () => {
    expect(
      envelopeStageDate(envelope("DRAFT"), {
        sentAt: dates.sentAt,
        declinedAt: null,
      }),
    ).toBeNull();
  });

  it("gives null for a voided envelope with no voided date, and does not fall back to the sent date", () => {
    expect(
      envelopeStageDate(envelope("VOIDED", { voidedAt: null }), {
        sentAt: dates.sentAt,
        declinedAt: null,
      }),
    ).toBeNull();
  });
});
