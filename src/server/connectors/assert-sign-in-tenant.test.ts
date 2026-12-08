import { describe, expect, it } from "vitest";
import { assertSignInTenant } from "./assert-sign-in-tenant";

describe("assertSignInTenant", () => {
  it("accepts a GUID in either case and refuses a domain name", () => {
    expect(() => assertSignInTenant("11111111-1111-4111-8111-111111111111")).not.toThrow();
    expect(() => assertSignInTenant("ABCDEF12-1111-4111-8111-111111111111")).not.toThrow();
    expect(() => assertSignInTenant("firm.onmicrosoft.com")).toThrow(/GUID/);
  });
});
