import { describe, expect, it } from "vitest";
import { envelopeEventDates } from "./envelope-event-dates";

const at = (iso: string) => new Date(iso);

describe("envelopeEventDates", () => {
  it("keeps the first SENT of an envelope", () => {
    const dates = envelopeEventDates([
      {
        envelopeId: "e1",
        action: "SENT",
        createdAt: at("2026-12-01T02:00:00Z"),
      },
      {
        envelopeId: "e1",
        action: "SENT",
        createdAt: at("2026-12-02T02:00:00Z"),
      },
    ]);
    expect(dates.get("e1")?.sentAt).toEqual(at("2026-12-01T02:00:00Z"));
  });

  it("keeps the last DECLINED of an envelope", () => {
    const dates = envelopeEventDates([
      {
        envelopeId: "e1",
        action: "DECLINED",
        createdAt: at("2026-12-01T02:00:00Z"),
      },
      {
        envelopeId: "e1",
        action: "DECLINED",
        createdAt: at("2026-12-02T02:00:00Z"),
      },
    ]);
    expect(dates.get("e1")?.declinedAt).toEqual(at("2026-12-02T02:00:00Z"));
  });

  it("keeps envelopes apart, and leaves out an envelope with no such event", () => {
    const dates = envelopeEventDates([
      {
        envelopeId: "e1",
        action: "SENT",
        createdAt: at("2026-12-01T02:00:00Z"),
      },
      {
        envelopeId: "e2",
        action: "DECLINED",
        createdAt: at("2026-12-03T02:00:00Z"),
      },
    ]);
    expect(dates.get("e1")).toEqual({
      sentAt: at("2026-12-01T02:00:00Z"),
      declinedAt: null,
    });
    expect(dates.get("e2")).toEqual({
      sentAt: null,
      declinedAt: at("2026-12-03T02:00:00Z"),
    });
    expect(dates.has("e3")).toBe(false);
  });
});
