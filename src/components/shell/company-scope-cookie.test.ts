import { describe, expect, it } from "vitest";
import { companyScopeCookie } from "./company-scope-cookie";

describe("companyScopeCookie", () => {
  it("keeps a chosen company for a year", () => {
    expect(companyScopeCookie("abc 1")).toBe("op_company=abc%201; max-age=31536000; path=/; samesite=lax");
  });
  it("removes the cookie for all companies or no id", () => {
    for (const none of ["all", ""]) expect(companyScopeCookie(none)).toBe("op_company=; max-age=0; path=/; samesite=lax");
  });
});
