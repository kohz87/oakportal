import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { buildIdNumberValue } from "./build-id-number-value";

beforeEach(() => {
  process.env.ENCRYPTION_KEY = "cd".repeat(32);
});

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
});

describe("buildIdNumberValue", () => {
  it("returns a mask and an encrypted value, never the clear number", () => {
    const value = buildIdNumberValue("S1234567D");
    expect(JSON.stringify(value)).not.toContain("1234567");
    expect(value.masked).toBe("S••••567D");
    expect(decryptIdNumber(value.encrypted)).toBe("S1234567D");
  });
});
