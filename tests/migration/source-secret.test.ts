import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { decryptSourceSecret } from "../../scripts/migration/migrate/transform/decrypt-source-secret";
import { reencryptSourceSecret } from "../../scripts/migration/migrate/transform/reencrypt-source-secret";
import { oakcloudEncrypt } from "../../scripts/migration/fixture/lib/oakcloud-encrypt";

beforeAll(() => {
  // A test-only target key, never used outside tests.
  process.env.ENCRYPTION_KEY = "22".repeat(32);
});

const KEY = "made-up-source-key-for-tests-0123456789";
const PLAIN = JSON.stringify({ apiKey: "sk-or-made-up-secret-value" });

describe("decryptSourceSecret", () => {
  it("reads Oakcloud's iv:tag:data hex layout with a SHA-256 keyed AES-256-GCM", () => {
    expect(decryptSourceSecret(oakcloudEncrypt(PLAIN, KEY), KEY)).toBe(PLAIN);
  });

  it("rejects a wrong key without echoing the value or the key", () => {
    const sealed = oakcloudEncrypt(PLAIN, KEY);
    expect(() => decryptSourceSecret(sealed, "another-made-up-key-00000000000000")).toThrow("could not be decrypted");
    try {
      decryptSourceSecret(sealed, "another-made-up-key-00000000000000");
    } catch (err) {
      expect((err as Error).message).not.toContain("another-made-up-key");
      expect((err as Error).message).not.toContain(sealed);
    }
  });

  it("rejects a tampered tag or data", () => {
    const [iv, tag, data] = oakcloudEncrypt(PLAIN, KEY).split(":");
    const flip = (hex: string): string => (hex[0] === "0" ? "1" : "0") + hex.slice(1);
    expect(() => decryptSourceSecret([iv, flip(tag), data].join(":"), KEY)).toThrow("could not be decrypted");
    expect(() => decryptSourceSecret([iv, tag, flip(data)].join(":"), KEY)).toThrow("could not be decrypted");
  });

  it("rejects malformed input with fixed messages that hold none of the input", () => {
    for (const bad of ["", "plain text secret", "aa:bb", "zz:zz:zz", "v1:AAAA:BBBB:CCCC", "00:00:00"]) {
      let message = "";
      try {
        decryptSourceSecret(bad, KEY);
      } catch (err) {
        message = (err as Error).message;
      }
      expect(message).toMatch(/unknown format|invalid IV or tag length/);
      if (bad.length > 4) expect(message).not.toContain(bad);
    }
  });

  it("rejects an IV of Oakportal's length (12 bytes): Oakcloud uses 16", () => {
    const iv = randomBytes(12).toString("hex");
    expect(() => decryptSourceSecret([iv, "00".repeat(16), "00"].join(":"), KEY)).toThrow("invalid IV or tag length");
  });
});

describe("reencryptSourceSecret", () => {
  it("re-encrypts under Oakportal's key so decryptText reads it back", () => {
    const out = reencryptSourceSecret(decryptSourceSecret(oakcloudEncrypt(PLAIN, KEY), KEY));
    expect(out).not.toBeNull();
    expect(out).toMatch(/^v1:/);
    expect(out).not.toContain("sk-or-made-up");
    expect(JSON.parse(decryptText(out as string))).toEqual({ apiKey: "sk-or-made-up-secret-value" });
  });

  it("applies the reshape before encrypting, and returns null when the reshape refuses", () => {
    const sealed = oakcloudEncrypt(PLAIN, KEY);
    const shaped = reencryptSourceSecret(decryptSourceSecret(sealed, KEY), (plain) => ({ provider: "openrouter", apiKey: plain.apiKey }));
    expect(JSON.parse(decryptText(shaped as string))).toEqual({ provider: "openrouter", apiKey: "sk-or-made-up-secret-value" });
    expect(reencryptSourceSecret(decryptSourceSecret(sealed, KEY), () => null)).toBeNull();
  });

  it("gives a fixed message, not the plain text, when the secret is not a JSON object", () => {
    for (const plain of ["not json: top-secret-token", "[1,2]", "\"text\""]) {
      let message = "";
      try {
        reencryptSourceSecret(decryptSourceSecret(oakcloudEncrypt(plain, KEY), KEY));
      } catch (err) {
        message = (err as Error).message;
      }
      expect(message).toBe("A source secret is not a JSON object.");
    }
  });
});
