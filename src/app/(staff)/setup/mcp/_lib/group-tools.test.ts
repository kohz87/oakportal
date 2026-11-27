import { describe, expect, it } from "vitest";
import type { McpToolState } from "@/lib/mcp/tool-types";
import { groupTools } from "./group-tools";

const tool = (name: string, resource: McpToolState["resource"]): McpToolState => ({
  name,
  title: name,
  description: "",
  kind: "read",
  resource,
  enabled: true,
});

describe("groupTools", () => {
  it("groups by resource and keeps catalogue order", () => {
    const groups = groupTools([tool("a", "companies"), tool("b", "deadlines"), tool("c", "companies")]);
    expect(groups.map((group) => group.label)).toEqual(["Companies", "Deadlines"]);
    expect(groups[0]!.tools.map((entry) => entry.name)).toEqual(["a", "c"]);
  });
});
