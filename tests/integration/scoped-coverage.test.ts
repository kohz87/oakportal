import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BUSINESS_MODELS } from "@/lib/db/business-models";

// Models that have workspaceId but are identity or system tables. They are never exposed through
// the scoped client; they are read raw inside the auth, permissions and workspace modules.
const GLOBAL_WITH_WORKSPACE = ["Membership", "Session", "JobRun"];
// Whole-install backup records: no workspaceId, so the scoped client never sees them. Only src/lib/backup/** reads or writes them.
const GLOBAL_WITHOUT_WORKSPACE = ["SystemBackup", "BackupSettings"];

const schemaDir = join(process.cwd(), "prisma", "schema");
const schema = readdirSync(schemaDir)
  .filter((f) => f.endsWith(".prisma"))
  .map((f) => readFileSync(join(schemaDir, f), "utf8"))
  .join("\n");

// Each model block: "model Name {" ... "}" at the start of a line.
function modelBlocks(source: string): { name: string; body: string }[] {
  const blocks: { name: string; body: string }[] = [];
  const pattern = /^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm;
  for (const match of source.matchAll(pattern)) {
    blocks.push({ name: match[1], body: match[2] });
  }
  return blocks;
}

const blocks = modelBlocks(schema);
const modelsWithWorkspace = blocks.filter((b) => /^\s*workspaceId\s/m.test(b.body)).map((b) => b.name);

describe("scoped client coverage", () => {
  it("finds the models from the schema", () => {
    expect(blocks.length).toBeGreaterThan(0);
  });

  it("every model with workspaceId is a business model or an explicit global", () => {
    const business: readonly string[] = BUSINESS_MODELS;
    const uncovered = modelsWithWorkspace.filter(
      (name) => !business.includes(name) && !GLOBAL_WITH_WORKSPACE.includes(name),
    );
    expect(uncovered).toEqual([]);
  });

  it("global backup models carry no workspaceId and are not business models", () => {
    const business: readonly string[] = BUSINESS_MODELS;
    for (const name of GLOBAL_WITHOUT_WORKSPACE) {
      expect(modelsWithWorkspace).not.toContain(name);
      expect(business).not.toContain(name);
      expect(blocks.map((b) => b.name)).toContain(name);
    }
  });

  it("every business model exists in the schema", () => {
    const names = blocks.map((b) => b.name);
    const missing = BUSINESS_MODELS.filter((name) => !names.includes(name));
    expect(missing).toEqual([]);
  });
});
