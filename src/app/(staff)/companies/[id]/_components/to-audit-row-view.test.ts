import { describe, expect, it } from "vitest";
import { toAuditRowView } from "./to-audit-row-view";

describe("toAuditRowView", () => {
  it("shows the time in Singapore, the action in words and the channel label", () => {
    const view = toAuditRowView({
      id: "a1",
      at: new Date("2026-11-25T03:24:00Z"),
      action: "COMPANY_OFFICER_ADDED",
      kind: "change",
      summary: "Added officer Mei Ling Tan",
      actorName: "Mei Ling Tan",
      channel: "MCP",
    });
    expect(view.when).toBe("25 Nov 2026, 11:24");
    expect(view.actionLabel).toBe("Company officer added");
    expect(view.tone).toBe("green");
    expect(view.through).toBe("Agent (MCP)");
  });
});
