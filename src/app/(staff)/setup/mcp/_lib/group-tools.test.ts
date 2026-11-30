import { describe, expect, it } from "vitest";
import type { McpToolKind, McpToolState } from "@/lib/mcp/tool-types";
import { groupTools } from "./group-tools";

const tool = (name: string, kind: McpToolKind): McpToolState => ({
  name,
  title: name,
  description: "",
  kind,
  resource: "companies",
  enabled: true,
});

describe("groupTools", () => {
  it("groups by kind in the order Read, Proposes, Reports, Acts directly", () => {
    const groups = groupTools([tool("send", "act"), tool("note", "report"), tool("a", "read"), tool("p", "write"), tool("b", "read")]);
    expect(groups.map((group) => group.label)).toEqual(["Read", "Proposes", "Reports", "Acts directly"]);
    expect(groups[0]!.tools.map((entry) => entry.name)).toEqual(["a", "b"]);
  });

  it("leaves out a kind that has no tools", () => {
    expect(groupTools([tool("a", "read"), tool("send", "act")]).map((group) => group.key)).toEqual(["read", "act"]);
    expect(groupTools([])).toEqual([]);
  });
});
