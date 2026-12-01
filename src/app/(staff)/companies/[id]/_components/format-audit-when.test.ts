import { describe, expect, it } from "vitest";
import { formatAuditWhen } from "./format-audit-when";

describe("formatAuditWhen", () => {
  it("drops the comma between the date and the time", () => {
    expect(formatAuditWhen(new Date("2026-11-25T03:24:00Z"))).toBe("25 Nov 2026, 11:24");
  });
});
