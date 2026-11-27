import { beforeAll, describe, expect, it } from "vitest";
import { deriveSubkey } from "./derive-subkey";
import { getEncryptionKey } from "./encryption-key";

beforeAll(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

describe("deriveSubkey", () => {
  it("is stable for one label, differs between labels, and is never the raw key", () => {
    const first = deriveSubkey("form-view-rate");
    expect(first).toHaveLength(32);
    expect(deriveSubkey("form-view-rate").equals(first)).toBe(true);
    expect(deriveSubkey("another-purpose").equals(first)).toBe(false);
    expect(first.equals(getEncryptionKey())).toBe(false);
  });
});
