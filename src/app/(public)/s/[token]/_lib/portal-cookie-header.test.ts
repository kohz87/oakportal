import { describe, expect, it } from "vitest";
import { portalCookieHeader } from "./portal-cookie-header";

describe("portalCookieHeader", () => {
  it("scopes the cookie to the signing link, HttpOnly and Lax, with the given lifetime", () => {
    const header = portalCookieHeader("made-up-token", "zzRecipientA", "value", 1800);
    expect(header.startsWith("oak_portal_zzRecipientA=value; ")).toBe(true);
    expect(header.includes("Path=/s/made-up-token")).toBe(true);
    expect(header.includes("HttpOnly")).toBe(true);
    expect(header.includes("SameSite=Lax")).toBe(true);
    expect(header.includes("Max-Age=1800")).toBe(true);
  });

  it("is never Strict, so the cookie reaches the page after the hand-off redirect", () => {
    expect(portalCookieHeader("made-up-token", "zzRecipientA", "value", 1800).includes("SameSite=Strict")).toBe(false);
  });
});
