import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { loadFullIdNumbers } from "./load-full-id-numbers";

const TEST_KEY = "ab".repeat(32);
const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

beforeEach(() => {
  process.env.ENCRYPTION_KEY = TEST_KEY;
});

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("loadFullIdNumbers", () => {
  it("decrypts each target by key", () => {
    const numbers = loadFullIdNumbers([{ key: "officer:o1", encrypted: encryptText("S1234567D") }]);
    expect(numbers.get("officer:o1")).toBe("S1234567D");
  });

  it("fails with the plain message and no value when a payload is damaged", () => {
    const damaged = encryptText("S7654321E").slice(0, -4) + "AAAA";
    let caught: unknown = null;
    try {
      loadFullIdNumbers([{ key: "officer:o2", encrypted: damaged }]);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect((caught as Error).message).toBe("An ID number could not be read. Check it on the person's record, then generate again.");
    expect((caught as Error).message).not.toContain("7654321");
  });
});
