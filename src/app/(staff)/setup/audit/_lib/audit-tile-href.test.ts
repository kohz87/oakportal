import { describe, expect, it } from "vitest";
import { auditTileHref } from "./audit-tile-href";

// 1 Dec 2026 in Singapore is 30 Nov in UTC, so the day key must come from the Singapore calendar.
const since = new Date("2026-12-01T00:00:00+08:00");

describe("auditTileHref", () => {
  it("links to the whole month with no filter when the tile has none", () => {
    expect(auditTileHref({}, since)).toBe("/setup/audit?from=2026-12-01");
  });

  it("keeps only the channel the MCP tile counts, plus the month start", () => {
    expect(auditTileHref({ channel: "MCP" }, since)).toBe("/setup/audit?channel=MCP&from=2026-12-01");
  });

  it("keeps only the channel the client-link tile counts, plus the month start", () => {
    expect(auditTileHref({ channel: "CLIENT_LINK" }, since)).toBe("/setup/audit?channel=CLIENT_LINK&from=2026-12-01");
  });

  it("uses the Singapore day of the 24-hour cut-off for the failed-logins tile", () => {
    expect(auditTileHref({ action: "SIGN_IN_FAILED" }, new Date("2026-11-30T09:00:00+08:00"))).toBe(
      "/setup/audit?action=SIGN_IN_FAILED&from=2026-11-30",
    );
  });
});
