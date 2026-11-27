import { describe, expect, it } from "vitest";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { effectiveStatusWhere } from "./effective-status-where";

const now = new Date("2026-11-28T10:00:00Z");
const past = new Date("2026-11-27T10:00:00Z");
const future = new Date("2026-12-05T10:00:00Z");

describe("effectiveEnvelopeStatus", () => {
  it("reads a sent or in-progress envelope past its expiry as Expired", () => {
    expect(effectiveEnvelopeStatus({ status: "SENT", expiresAt: past }, now)).toBe("EXPIRED");
    expect(effectiveEnvelopeStatus({ status: "IN_PROGRESS", expiresAt: now }, now)).toBe("EXPIRED");
  });
  it("leaves open-ended, future and closed envelopes alone", () => {
    expect(effectiveEnvelopeStatus({ status: "SENT", expiresAt: null }, now)).toBe("SENT");
    expect(effectiveEnvelopeStatus({ status: "IN_PROGRESS", expiresAt: future }, now)).toBe("IN_PROGRESS");
    expect(effectiveEnvelopeStatus({ status: "COMPLETED", expiresAt: past }, now)).toBe("COMPLETED");
    expect(effectiveEnvelopeStatus({ status: "DECLINED", expiresAt: past }, now)).toBe("DECLINED");
    expect(effectiveEnvelopeStatus({ status: "DRAFT", expiresAt: past }, now)).toBe("DRAFT");
  });
});

describe("effectiveStatusWhere", () => {
  it("splits stored, still-valid live and lapsed live statuses", () => {
    expect(effectiveStatusWhere(["VOIDED", "EXPIRED"], now).OR).toEqual([
      { status: { in: ["VOIDED", "EXPIRED"] } },
      { status: { in: ["SENT", "IN_PROGRESS"] }, expiresAt: { lte: now } },
    ]);
    expect(effectiveStatusWhere(["SENT"], now).OR).toEqual([
      { status: { in: ["SENT"] }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    ]);
  });
});
