import { describe, expect, it } from "vitest";
import { findCatalogueTool } from "./find-catalogue-tool";
import { MCP_TOOL_CATALOGUE } from "./tool-catalogue";
import { resolveToolStates } from "./resolve-tool-states";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { ACT_TOOL_NAMES } from "./act-tool-names";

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

  it("lists post_score_reply as a report tool that is on by default", () => {
    const tool = findCatalogueTool("post_score_reply");
    expect(tool).toMatchObject({ kind: "report", resource: "mcp" });
    expect(resolveToolStates(MCP_TOOL_CATALOGUE, new Map()).find((state) => state.name === "post_score_reply")?.enabled).toBe(true);
  });

  it("finds a tool by name and returns undefined for an unknown one", () => {
    expect(findCatalogueTool("search_companies")?.kind).toBe("read");
    expect(findCatalogueTool("delete_everything")).toBeUndefined();
  });

  it("lists exactly the act tools in ACT_TOOL_NAMES", () => {
    const acts = MCP_TOOL_CATALOGUE.filter((tool) => tool.kind === "act").map((tool) => tool.name);
    expect([...acts].sort()).toEqual([...ACT_TOOL_NAMES].sort());
  });

  it("starts an act tool off and every other kind on when no switch is saved", () => {
    for (const tool of resolveToolStates(MCP_TOOL_CATALOGUE, new Map())) {
      expect(tool.enabled).toBe(tool.kind !== "act");
    }
    const on = resolveToolStates(MCP_TOOL_CATALOGUE, new Map([["send_client_email", true]]));
    expect(on.find((tool) => tool.name === "send_client_email")?.enabled).toBe(true);
  });

  it("has no restore or purge tool, and no tool for settings an agent must never touch", () => {
    for (const tool of MCP_TOOL_CATALOGUE) {
      expect(tool.name + " " + tool.description).not.toMatch(/restor|purge/i);
      expect(tool.name).not.toMatch(/smtp|connector|trigger|token|grant|permission|security|sign_in|password|schedule|tool_setting|set_tool/);
    }
  });

  it("lists the onboarding tools with their kinds", () => {
    const expected: [string, string][] = [
      ["list_service_catalogue", "read"],
      ["list_templates", "read"],
      ["create_company_proposal", "write"],
      ["add_service_proposal", "write"],
      ["send_envelope_proposal", "write"],
      ["generate_document", "act"],
      ["prepare_envelope", "act"],
    ];
    for (const [name, kind] of expected) expect(findCatalogueTool(name)?.kind).toBe(kind);
  });

  it("treats a tool with no saved switch as on", () => {
    const states = resolveToolStates(MCP_TOOL_CATALOGUE, new Map([["search_companies", false]]));
    expect(states.find((tool) => tool.name === "search_companies")?.enabled).toBe(false);
    expect(states.find((tool) => tool.name === "get_company")?.enabled).toBe(true);
    expect(states).toHaveLength(MCP_TOOL_CATALOGUE.length);
  });
});
