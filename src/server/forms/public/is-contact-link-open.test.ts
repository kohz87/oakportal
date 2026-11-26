import { describe, expect, it } from "vitest";
import { isContactLinkOpen } from "./is-contact-link-open";

const now = new Date("2026-11-27T02:00:00Z");
const base = { id: "l1", submissionId: null, expiresAt: null, unlinkedAt: null };

describe("isContactLinkOpen", () => {
  it("is open until it is used, unlinked or past its expiry", () => {
    expect(isContactLinkOpen(base, now)).toBe(true);
    expect(isContactLinkOpen({ ...base, submissionId: "s1" }, now)).toBe(false);
    expect(isContactLinkOpen({ ...base, unlinkedAt: now }, now)).toBe(false);
    expect(isContactLinkOpen({ ...base, expiresAt: new Date("2026-11-26T00:00:00Z") }, now)).toBe(false);
    expect(isContactLinkOpen({ ...base, expiresAt: new Date("2026-12-26T00:00:00Z") }, now)).toBe(true);
  });
});
