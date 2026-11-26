import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptText } from "./decrypt-text";
import { encryptText } from "./encrypt-text";

const TEST_KEY = "ab".repeat(32);
const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

beforeEach(() => {
  process.env.ENCRYPTION_KEY = TEST_KEY;
});

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("encryptText / decryptText", () => {
  it("round-trips UTF-8 text", () => {
    const text = JSON.stringify({ host: "smtp.harbourline.example", pass: "SGD 1,200.00 secret" });
    expect(decryptText(encryptText(text))).toBe(text);
  });

  it("uses the v1 layout with four parts and a 12-byte IV and 16-byte tag", () => {
    const parts = encryptText("hello").split(":");
    expect(parts).toHaveLength(4);
    expect(parts[0]).toBe("v1");
    expect(Buffer.from(parts[1], "base64")).toHaveLength(12);
    expect(Buffer.from(parts[2], "base64")).toHaveLength(16);
  });

  it("uses a fresh IV for every encryption", () => {
    expect(encryptText("same text")).not.toBe(encryptText("same text"));
  });

  it("rejects altered ciphertext", () => {
    const [version, iv, tag, data] = encryptText("hello").split(":");
    const flipped = Buffer.from(data, "base64");
    flipped[0] ^= 0xff;
    expect(() => decryptText([version, iv, tag, flipped.toString("base64")].join(":"))).toThrow(/could not decrypt/i);
  });

  it("rejects unknown versions", () => {
    expect(() => decryptText("v9:AAAA:AAAA:AAAA")).toThrow(/unknown format/);
  });

  it("fails with a clear error when ENCRYPTION_KEY is missing", () => {
    delete process.env.ENCRYPTION_KEY;
    expect(() => encryptText("x")).toThrow(/ENCRYPTION_KEY is not set/);
  });

  it("rejects a key that is not 64 hex characters", () => {
    process.env.ENCRYPTION_KEY = "abc123";
    expect(() => encryptText("x")).toThrow(/64 hex characters/);
  });
});
