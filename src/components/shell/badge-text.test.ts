import { describe, expect, it } from "vitest";
import { badgeText } from "./badge-text";

describe("badgeText", () => {
  it("joins the count and what it counts", () => {
    expect(badgeText({ count: 5, label: "envelopes waiting for a signer" })).toBe("5 envelopes waiting for a signer");
  });
  it("gives nothing without a label", () => {
    expect(badgeText({ count: 5 })).toBeUndefined();
  });
});
