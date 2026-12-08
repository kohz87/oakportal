import { describe, expect, it } from "vitest";
import { retryWaitOf } from "./retry-wait-of";

describe("retryWaitOf", () => {
  it("reads Retry-After as seconds", () => expect(retryWaitOf("3", 1, 0)).toBe(3000));
  it("reads Retry-After as an HTTP date", () => expect(retryWaitOf(new Date(10_000).toUTCString(), 1, 4000)).toBe(6000));
  it("never waits for a date in the past", () => expect(retryWaitOf(new Date(0).toUTCString(), 1, 5000)).toBe(0));
  it("returns null when Retry-After is over the 30 second cap, as seconds or as a date", () => {
    expect(retryWaitOf("31", 1, 0)).toBeNull();
    expect(retryWaitOf("86400", 1, 0)).toBeNull();
    expect(retryWaitOf(new Date(60_000).toUTCString(), 1, 0)).toBeNull();
    expect(retryWaitOf("30", 1, 0)).toBe(30_000);
  });
  it("doubles from one second without a usable Retry-After", () => {
    expect(retryWaitOf(null, 1, 0)).toBe(1000);
    expect(retryWaitOf("soon", 2, 0)).toBe(2000);
  });
  it("does not take junk for a date", () => {
    expect(retryWaitOf("1.5", 1, 5000)).toBe(1000);
    expect(retryWaitOf("-3", 2, 5000)).toBe(2000);
    expect(retryWaitOf("2026-10-21", 1, 0)).toBe(1000);
    expect(retryWaitOf("Oct 21 2026", 1, 0)).toBe(1000);
  });
});
