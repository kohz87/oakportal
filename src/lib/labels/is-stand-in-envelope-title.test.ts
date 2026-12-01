import { describe, expect, it } from "vitest";
import { isStandInEnvelopeTitle } from "./is-stand-in-envelope-title";

describe("isStandInEnvelopeTitle", () => {
  it("is true for a code and for the placeholder", () => {
    expect(isStandInEnvelopeTitle("39fa0ed3-334c-4e0a-9d7e-0c2b1a3f4e5d")).toBe(true);
    expect(isStandInEnvelopeTitle("New envelope")).toBe(true);
  });
  it("is false for a real title", () => {
    expect(isStandInEnvelopeTitle("Loan agreement")).toBe(false);
  });
});
