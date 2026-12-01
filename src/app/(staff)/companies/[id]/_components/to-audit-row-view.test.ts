import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { toAuditRowView } from "./to-audit-row-view";

const NOW = new Date("2026-11-27T05:00:00+08:00");

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterAll(() => {
  vi.useRealTimers();
});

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
    expect(view.actionLabel).toBe("Added");
    expect(view.tone).toBe("green");
    expect(view.through).toBe("Agent (MCP)");
  });
});
