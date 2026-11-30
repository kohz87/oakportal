import { describe, expect, it } from "vitest";
import { scoreStatusText } from "./score-status-text";
import { tokenRows } from "./token-rows";
import { toolKindLabel } from "./tool-kind-label";

const now = new Date("2026-11-27T00:00:00Z");

describe("MCP screen view helpers", () => {
  it("shows token rows with the prefix only and the right action", () => {
    const rows = tokenRows(
      [
        { id: "t1", name: "Claude Desktop", tokenPrefix: "oak_AbCd", scopes: ["search_companies"], createdAt: now, expiresAt: null, lastUsedAt: null, revokedAt: null },
        { id: "t2", name: "Old agent", tokenPrefix: "oak_ZZZZ", scopes: [], createdAt: now, expiresAt: null, lastUsedAt: null, revokedAt: now },
      ],
      now,
    );
    expect(rows[0]).toMatchObject({ prefixText: "oak_AbCd•••••", toolCount: 1, expires: "No expiry", lastUsed: "Never", canRevoke: true });
    expect(rows[0]!.status.label).toBe("Active");
    expect(rows[1]).toMatchObject({ canRevoke: false });
    expect(rows[1]!.status.label).toBe("Revoked");
    expect(JSON.stringify(rows)).not.toContain("tokenHash");
  });

  it("shows the Score connection's token as following the switches", () => {
    const base = { tokenPrefix: "oak_Sc", scopes: ["search_companies"], createdAt: now, expiresAt: null, lastUsedAt: null, revokedAt: null };
    const rows = tokenRows([{ ...base, id: "score", name: "Score" }, { ...base, id: "other", name: "Hand made" }], now, "score");
    expect(rows[0]!.followsSwitches).toBe(true);
    expect(rows[1]!.followsSwitches).toBe(false);
    expect(tokenRows([{ ...base, id: "score", name: "Score" }], now)[0]!.followsSwitches).toBe(false);
  });

  it("describes Score's connection in one line", () => {
    expect(scoreStatusText(false, null, null)).toMatch(/^Not connected/);
    expect(scoreStatusText(true, now, "https://score.example.com")).toBe("Connected to https://score.example.com since 27 Nov 2026.");
  });

  it("labels each tool kind", () => {
    expect(toolKindLabel("write")).toBe("Approval");
    expect(toolKindLabel("report")).toBe("Report-back");
    expect(toolKindLabel("act")).toBe("Acts directly");
    expect(toolKindLabel("read")).toBeNull();
  });
});
