import { describe, expect, it } from "vitest";
import { isRequestExpired } from "./is-request-expired";
import { requestExpiresAt } from "./request-expiry";

const DAY = 24 * 60 * 60 * 1000;

describe("request expiry", () => {
  it("runs 30 days past the due date, or past the send date when there is none or it has passed", () => {
    const now = new Date("2026-11-27T00:00:00Z");
    expect(requestExpiresAt(new Date("2026-12-10T00:00:00Z"), now).getTime()).toBe(new Date("2026-12-10T00:00:00Z").getTime() + 30 * DAY);
    expect(requestExpiresAt(null, now).getTime()).toBe(now.getTime() + 30 * DAY);
    expect(requestExpiresAt(new Date("2026-01-01T00:00:00Z"), now).getTime()).toBe(now.getTime() + 30 * DAY);
  });

  it("never expires without a date", () => {
    expect(isRequestExpired(null, new Date())).toBe(false);
    expect(isRequestExpired(new Date("2026-11-26T00:00:00Z"), new Date("2026-11-27T00:00:00Z"))).toBe(true);
  });
});
