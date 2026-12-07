import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";

// Bugs (86804eb5, c91efdb3, 248711c8): completed envelopes showed Expired; overdue live envelopes showed Sent until the job ran.
const status = fc.constantFrom("DRAFT", "SENT", "IN_PROGRESS", "COMPLETED", "DECLINED", "VOIDED", "EXPIRED");
const instant = fc.integer({ min: 1_600_000_000_000, max: 1_900_000_000_000 }).map((ms) => new Date(ms));

describe("effectiveEnvelopeStatus", () => {
  it("only a sent or in-progress envelope at or past its expiry reads EXPIRED; every other status comes back as it is", () => {
    fc.assert(
      fc.property(status, fc.option(instant, { nil: null }), instant, (s, expiresAt, now) => {
        const result = effectiveEnvelopeStatus({ status: s, expiresAt }, now);
        const live = s === "SENT" || s === "IN_PROGRESS";
        const overdue = expiresAt !== null && expiresAt.getTime() <= now.getTime();
        expect(result).toBe(live && overdue ? "EXPIRED" : s);
      }),
      { numRuns: 300 },
    );
  });

  it("treats the exact expiry instant as expired", () => {
    const at = new Date("2026-12-01T00:00:00Z");
    expect(effectiveEnvelopeStatus({ status: "SENT", expiresAt: at }, at)).toBe("EXPIRED");
    expect(effectiveEnvelopeStatus({ status: "COMPLETED", expiresAt: at }, new Date(at.getTime() + 1))).toBe("COMPLETED");
  });
});
