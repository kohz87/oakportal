import { describe, expect, it, vi } from "vitest";
import { loadAuditDetail } from "./load-audit-detail";

const entry = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/server/audit-log/get-audit-entry", () => ({ getAuditEntry: async () => entry.value }));

describe("loadAuditDetail source", () => {
  const load = async (channel: string, resource: string) => {
    entry.value = { id: "a1", action: "X", summary: "x", at: new Date("2026-12-11T16:17:00Z"), actorName: "Mei", channel, resource, resourceId: null, ip: null, before: null, after: null };
    return (await loadAuditDetail({} as never, "a1"))?.source;
  };

  it("matches the list: the area only for a portal change", async () => {
    expect(await load("PORTAL", "esigning")).toBe("E-signing");
    expect(await load("CLIENT_LINK", "esigning")).toBe("Client link");
    expect(await load("MCP", "forms")).toBe("Agent (MCP)");
  });
});
