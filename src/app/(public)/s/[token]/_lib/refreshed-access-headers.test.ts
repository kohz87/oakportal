import { beforeAll, describe, expect, it } from "vitest";
import { refreshedAccessHeaders } from "./refreshed-access-headers";
import type { LinkContext } from "./load-link-context";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});

const link = (requiresAccessCode: boolean, accessVerified: boolean) =>
  ({ recipientId: "r1", accessVerified, now: new Date("2026-11-28T10:00:00Z"), session: { recipient: { requiresAccessCode, sessionVersion: 1 } } }) as unknown as LinkContext;

describe("refreshedAccessHeaders", () => {
  it("sets a fresh cookie for a verified code-protected signer", () => {
    expect(refreshedAccessHeaders("tok", link(true, true))["Set-Cookie"]).toMatch(/^oak_sign_r1=\d+\./);
  });
  it("sets nothing without a verified code, or when no code is needed", () => {
    expect(refreshedAccessHeaders("tok", link(true, false))).toEqual({});
    expect(refreshedAccessHeaders("tok", link(false, true))).toEqual({});
  });
});
