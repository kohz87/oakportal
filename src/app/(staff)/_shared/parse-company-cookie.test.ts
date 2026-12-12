import { describe, expect, it } from "vitest";
import { parseCompanyCookie } from "./parse-company-cookie";

const UUID = "3f2b8c1e-9a4d-4e6f-b1a2-7c5d9e0f1a2b";
const DEFAULT_ID = "cm1abc234def567";

describe("parseCompanyCookie", () => {
  it("keeps an imported UUID company id", () => {
    expect(parseCompanyCookie(UUID)).toBe(UUID);
  });

  it("keeps a default company id", () => {
    expect(parseCompanyCookie(DEFAULT_ID)).toBe(DEFAULT_ID);
  });

  it.each([undefined, "", "all", "a;b", "a b", "-abc", "x".repeat(65)])("returns null for %s", (value) => {
    expect(parseCompanyCookie(value)).toBeNull();
  });
});
