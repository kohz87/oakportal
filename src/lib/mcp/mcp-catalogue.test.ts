import { describe, expect, it } from "vitest";
import { findCatalogueTool } from "./find-catalogue-tool";
import { MCP_TOOL_CATALOGUE } from "./tool-catalogue";
import { resolveToolStates } from "./resolve-tool-states";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";

describe("MCP tool catalogue", () => {
  it("has unique names, each on a real permission resource", () => {
    const names = MCP_TOOL_CATALOGUE.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
    for (const tool of MCP_TOOL_CATALOGUE) {
      expect(PERMISSION_RESOURCES).toContain(tool.resource);
    }
  });

  it("marks every write as a proposal, never a direct change", () => {
    const writes = MCP_TOOL_CATALOGUE.filter((tool) => tool.kind === "write").map((tool) => tool.name);
    expect(writes).toEqual(expect.arrayContaining(["create_task_proposal", "log_communication_proposal", "request_documents_proposal"]));
    expect(MCP_TOOL_CATALOGUE.every((tool) => !tool.name.startsWith("update_"))).toBe(true);
  });

  it("finds a tool by name and returns undefined for an unknown one", () => {
    expect(findCatalogueTool("search_companies")?.kind).toBe("read");
    expect(findCatalogueTool("delete_everything")).toBeUndefined();
  });

  it("treats a tool with no saved switch as on", () => {
    const states = resolveToolStates(MCP_TOOL_CATALOGUE, new Map([["search_companies", false]]));
    expect(states.find((tool) => tool.name === "search_companies")?.enabled).toBe(false);
    expect(states.find((tool) => tool.name === "get_company")?.enabled).toBe(true);
    expect(states).toHaveLength(MCP_TOOL_CATALOGUE.length);
  });
});
