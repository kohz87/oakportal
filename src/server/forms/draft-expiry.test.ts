import { describe, expect, it } from "vitest";
import { DRAFT_TTL_DAYS, draftExpiresAt } from "./draft-expiry";

const NOW = new Date("2026-12-20T00:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

describe("draftExpiresAt", () => {
  it("is 30 days on without a lifetime, as before", () => {
    expect(DRAFT_TTL_DAYS).toBe(30);
    expect(draftExpiresAt(NOW).getTime() - NOW.getTime()).toBe(30 * DAY);
  });
  it("uses the form's own number of days", () => {
    expect(draftExpiresAt(NOW, 5).getTime() - NOW.getTime()).toBe(5 * DAY);
  });
});
