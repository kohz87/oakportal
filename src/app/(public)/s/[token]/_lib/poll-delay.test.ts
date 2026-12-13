import { describe, expect, it } from "vitest";
import { pollDelay } from "./poll-delay";

const MINUTE = 60 * 1000;

describe("pollDelay", () => {
  it("backs off while files are being made: 3, 5, 8, 13, 20, 30, then 60 seconds", () => {
    const delays = [0, 1, 2, 3, 4, 5, 6, 7].map((attempt) => pollDelay("preparing", attempt, 0));
    expect(delays).toEqual([3000, 5000, 8000, 13000, 20000, 30000, 60000, 60000]);
  });

  it("polls a waiting or failed screen slowly: 30 seconds, then 60", () => {
    for (const phase of ["waiting", "failed"] as const) {
      expect([0, 1, 2].map((attempt) => pollDelay(phase, attempt, 0))).toEqual([30000, 60000, 60000]);
    }
  });

  it("stops once 15 minutes have passed on the page", () => {
    expect(pollDelay("preparing", 0, 15 * MINUTE - 1)).not.toBeNull();
    expect(pollDelay("preparing", 0, 15 * MINUTE)).toBeNull();
    expect(pollDelay("waiting", 0, 15 * MINUTE)).toBeNull();
  });
});
