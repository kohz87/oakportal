import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptIdNumber } from "./decrypt-id-number";
import { encryptIdNumber } from "./encrypt-id-number";

beforeEach(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
});

describe("encryptIdNumber", () => {
  it("stores the normalized number, never the typed form", () => {
    const payload = encryptIdNumber(" s 1234567-d ");
    expect(payload.startsWith("v1:")).toBe(true);
    expect(payload).not.toContain("1234567");
    expect(decryptIdNumber(payload)).toBe("S1234567D");
  });

  it("uses a fresh IV, so the same number encrypts differently each time", () => {
    expect(encryptIdNumber("S1234567D")).not.toBe(encryptIdNumber("S1234567D"));
  });
});

describe("decryptIdNumber", () => {
  it("rejects a value that is not in the encrypted layout", () => {
    expect(() => decryptIdNumber("plain-text")).toThrow(/unknown format/);
  });
});
