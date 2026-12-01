import { describe, expect, it } from "vitest";
import { recordLabel } from "./record-label";

describe("recordLabel", () => {
  it("names the envelope picker without asking for an ID", () => {
    expect(recordLabel("ESIGNING_ENVELOPE")).toBe("E-signing envelope");
  });
  it("asks for the ID only when the envelope has to be typed", () => {
    expect(recordLabel("ESIGNING_ENVELOPE", true)).toBe("E-signing envelope ID");
    expect(recordLabel("COMPANY", true)).toBe("Company");
  });
});
