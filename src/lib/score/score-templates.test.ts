import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MCP_TOOL_CATALOGUE } from "@/lib/mcp/tool-catalogue";
import { SCORE_ASK_TEMPLATE, SCORE_FIELD_MAPPING, SCORE_WORK_TEMPLATE } from "./score-templates";

describe("Score templates", () => {
  const docs = readFileSync(join(process.cwd(), "docs/SCORE-SETUP.md"), "utf8");

  it("appear in docs/SCORE-SETUP.md word for word", () => {
    expect(docs).toContain("`" + SCORE_ASK_TEMPLATE + "`");
    expect(docs).toContain("`" + SCORE_WORK_TEMPLATE + "`");
    expect(docs).toContain(SCORE_FIELD_MAPPING);
  });

  it("only name tools that exist in the MCP catalogue", () => {
    const kindWords = new Set(["hand_company", "overdue_deadlines", "declined_envelope", "intake_item", "pipeline_step", "vault_document"]);
    const names = new Set(MCP_TOOL_CATALOGUE.map((tool) => tool.name));
    for (const template of [SCORE_ASK_TEMPLATE, SCORE_WORK_TEMPLATE]) {
      const named = (template.match(/\b[a-z]+(?:_[a-z]+)+\b/g) ?? []).filter((word) => !kindWords.has(word));
      expect(named.length).toBeGreaterThan(0);
      for (const word of named) expect(names.has(word), word).toBe(true);
    }
  });

  it("name the input each tool takes, with the record id", () => {
    for (const phrase of ["companyId = record id", "envelopeId = record id", "proposalId = record id", "taskId = record id", "documentId = record id", "READY_FOR_REVIEW or BLOCKED, summary"]) {
      expect(SCORE_WORK_TEMPLATE).toContain(phrase);
    }
  });

  it("keep the wording the agents rely on", () => {
    expect(SCORE_ASK_TEMPLATE).toContain("word for word, tables included");
    expect(SCORE_ASK_TEMPLATE).toContain("post_score_reply with questionId {{recordId}}");
    expect(SCORE_WORK_TEMPLATE).toContain("kind {{kind}}");
    for (const kind of ["hand_company", "overdue_deadlines", "declined_envelope", "intake_item", "pipeline_step", "vault_document"]) {
      expect(SCORE_WORK_TEMPLATE).toContain(kind + ":");
    }
  });
});
