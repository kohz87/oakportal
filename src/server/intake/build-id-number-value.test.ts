import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { buildIdNumberValue } from "./build-id-number-value";
import { readIdNumberValue } from "./read-id-number-value";

beforeEach(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
});

describe("buildIdNumberValue", () => {
  it("stores the mask and the encrypted number only", () => {
    const value = buildIdNumberValue(" s 1234567-d ");
    expect(value.masked).toBe("S••••567D");
    expect(Object.keys(value).sort()).toEqual(["encrypted", "masked"]);
    expect(JSON.stringify(value)).not.toContain("1234567");
    expect(decryptIdNumber(value.encrypted)).toBe("S1234567D");
  });
});

describe("readIdNumberValue", () => {
  it("returns the clear number for the applier", () => {
    expect(readIdNumberValue(buildIdNumberValue("S1234567D"))).toBe("S1234567D");
  });

  it("refuses a value without an encrypted payload", () => {
    expect(() => readIdNumberValue({ masked: "S••••567D" })).toThrow(/cannot be read/);
  });
});
