import { describe, expect, it } from "vitest";
import { accessCodeMatches, generateAccessCode, hashAccessCode } from "./access-code";

describe("access code", () => {
  it("makes six-digit codes", () => {
    for (let i = 0; i < 20; i++) expect(generateAccessCode()).toMatch(/^\d{6}$/);
  });
  it("matches only the right code for the same recipient", () => {
    const hash = hashAccessCode("123456", "rcp1");
    expect(accessCodeMatches("123456", "rcp1", hash)).toBe(true);
    expect(accessCodeMatches("123457", "rcp1", hash)).toBe(false);
    expect(accessCodeMatches("123456", "rcp2", hash)).toBe(false);
  });
  it("rejects when no hash is stored", () => {
    expect(accessCodeMatches("123456", "rcp1", null)).toBe(false);
  });
});
