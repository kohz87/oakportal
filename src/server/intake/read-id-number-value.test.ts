import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildIdNumberValue } from "@/server/forms/build-id-number-value";
import { readIdNumberValue } from "./read-id-number-value";

beforeEach(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
});

describe("readIdNumberValue", () => {
  it("returns the clear number for the applier", () => {
    expect(readIdNumberValue(buildIdNumberValue("S1234567D"))).toBe("S1234567D");
  });

  it("refuses a value without an encrypted payload", () => {
    expect(() => readIdNumberValue({ masked: "S••••567D" })).toThrow(/cannot be read/);
  });
});
