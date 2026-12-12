import { describe, expect, it } from "vitest";
import { buildSigningLink } from "./build-signing-link";
import { hashSigningToken } from "./hash-signing-token";
import { accessModeFor } from "./access-mode-for";
import { placementFor } from "./recipient-placement";
import { toStoredSigningOrder } from "./signing-order-map";

describe("buildSigningLink", () => {
  it("joins the base, /s/ and the token without a double slash", () => {
    expect(buildSigningLink("https://docs.kopi.example/", "abc_-123")).toBe("https://docs.kopi.example/s/abc_-123");
  });
});

describe("hashSigningToken", () => {
  it("is a stable SHA-256 hex digest that does not contain the token", () => {
    const hash = hashSigningToken("token-value");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashSigningToken("token-value"));
    expect(hash.includes("token-value")).toBe(false);
  });
});

describe("accessModeFor", () => {
  it("asks for a code when required, whatever the delivery", () => {
    expect(accessModeFor("SHARE_LINK", true)).toBe("EMAIL_WITH_CODE");
    expect(accessModeFor("EMAIL", false)).toBe("EMAIL_LINK");
    expect(accessModeFor("SHARE_LINK", false)).toBe("MANUAL_LINK");
  });
});

describe("placementFor and toStoredSigningOrder", () => {
  it("maps GROUPS to MIXED and places each signer by mode", () => {
    expect(toStoredSigningOrder("GROUPS")).toBe("MIXED");
    expect(placementFor("PARALLEL", { type: "SIGNER", order: null, group: null }, 1)).toEqual({ signingOrder: null, signingGroup: null });
    expect(placementFor("SEQUENTIAL", { type: "SIGNER", order: null, group: null }, 2)).toEqual({ signingOrder: 2, signingGroup: null });
    expect(placementFor("MIXED", { type: "SIGNER", order: null, group: "C" }, 1)).toEqual({ signingOrder: 3, signingGroup: "C" });
    expect(placementFor("MIXED", { type: "CC", order: null, group: "A" }, 1)).toEqual({ signingOrder: null, signingGroup: null });
  });
});
