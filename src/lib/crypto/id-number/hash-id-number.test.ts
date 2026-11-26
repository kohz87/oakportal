import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashIdNumber } from "./hash-id-number";

const TEST_KEY = "ab".repeat(32);
const OTHER_KEY = "cd".repeat(32);

beforeEach(() => {
  process.env.ENCRYPTION_KEY = TEST_KEY;
});

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
});

describe("hashIdNumber", () => {
  it("returns 64 lower-case hex characters", () => {
    expect(hashIdNumber("S1234567D")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hashes the normalized form, so formatting does not change the hash", () => {
    expect(hashIdNumber("s 1234567-d")).toBe(hashIdNumber("S1234567D"));
  });

  it("gives different hashes for different numbers", () => {
    expect(hashIdNumber("S1234567D")).not.toBe(hashIdNumber("S1234568D"));
  });

  it("depends on ENCRYPTION_KEY", () => {
    const first = hashIdNumber("S1234567D");
    process.env.ENCRYPTION_KEY = OTHER_KEY;
    expect(hashIdNumber("S1234567D")).not.toBe(first);
  });
});
