import { describe, expect, it } from "vitest";
import { nearestExpiry } from "./nearest-expiry";

describe("nearestExpiry", () => {
  it("snaps a stored value to the closest choice", () => {
    expect(nearestExpiry(13)).toBe(14);
    expect(nearestExpiry(9)).toBe(7);
    expect(nearestExpiry(40)).toBe(30);
  });

  it("keeps zero as never", () => {
    expect(nearestExpiry(0)).toBe(0);
  });
});
