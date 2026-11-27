import { describe, expect, it } from "vitest";
import { buildFormViewCookie } from "./build-form-view-cookie";
import { formViewPixel } from "./form-view-pixel";
import { hasFormViewCookie } from "./has-form-view-cookie";
import { hashViewAddress } from "./hash-view-address";

process.env.ENCRYPTION_KEY ??= "ab".repeat(32);

describe("form view cookie", () => {
  it("builds a server-only session cookie scoped to the form", () => {
    const cookie = buildFormViewCookie("kl-abc123");
    expect(cookie).toContain("oak_fv_kl-abc123=1");
    expect(cookie).toContain("Path=/f/kl-abc123");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toMatch(/Max-Age|Expires/i);
  });

  it("finds the cookie of this form only", () => {
    expect(hasFormViewCookie("a=1; oak_fv_kl-abc123=1; b=2", "kl-abc123")).toBe(true);
    expect(hasFormViewCookie("oak_fv_other-form=1", "kl-abc123")).toBe(false);
    expect(hasFormViewCookie(null, "kl-abc123")).toBe(false);
  });

  it("answers a pixel and sets the cookie only when given one", () => {
    expect(formViewPixel().headers.get("set-cookie")).toBeNull();
    expect(formViewPixel("x=1").headers.get("set-cookie")).toBe("x=1");
    expect(formViewPixel().headers.get("content-type")).toBe("image/gif");
  });
});

describe("hashViewAddress", () => {
  it("never contains the address, is stable within a day and changes the next day", () => {
    const day1 = new Date("2026-11-27T01:00:00Z");
    const first = hashViewAddress("203.0.113.9", "kl-abc123", day1);
    expect(first).not.toContain("203");
    expect(first).toHaveLength(32);
    expect(hashViewAddress("203.0.113.9", "kl-abc123", new Date("2026-11-27T20:00:00Z"))).toBe(first);
    expect(hashViewAddress("203.0.113.9", "kl-abc123", new Date("2026-11-28T01:00:00Z"))).not.toBe(first);
    expect(hashViewAddress("203.0.113.10", "kl-abc123", day1)).not.toBe(first);
  });
});
