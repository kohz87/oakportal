import { describe, expect, it } from "vitest";
import { formatDateTime } from "@/lib/time/format";
import { readAuditSearch } from "./read-audit-search";
import { toAuditRowView } from "./to-audit-row-view";

describe("toAuditRowView", () => {
  it("shows the time as day, month, year, with a comma before the time", () => {
    const at = new Date("2026-12-11T16:17:00Z");
    const row = { id: "a1", at, actorName: "Mei Ling Tan", channel: "PORTAL", action: "COMPANY_UPDATED", summary: "Updated Kopi Lane Holdings" } as never;
    const view = toAuditRowView(row, readAuditSearch({}));
    expect(view.time).toBe(formatDateTime(at));
    expect(view.time).toBe("12 Dec 2026, 00:17");
  });
});
