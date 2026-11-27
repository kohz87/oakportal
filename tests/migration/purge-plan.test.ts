import "../integration/load-test-env";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { planPurgeSteps } from "../../scripts/migration/repair/lib/purge-plan-steps";

afterAll(async () => {
  await db.$disconnect();
});

// Models of prisma/schema that have a workspaceId field, read from the schema files (an independent source from the database catalog).
function schemaModelsWithWorkspaceId(): string[] {
  const dir = join(process.cwd(), "prisma/schema");
  const names: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".prisma"))) {
    const text = readFileSync(join(dir, file), "utf8");
    for (const match of text.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
      if (/^\s+workspaceId\s+String\b/m.test(match[2]) && match[1] !== "Workspace") names.push(match[1]);
    }
  }
  return names;
}

describe("the purge plan", () => {
  it("covers every table of the schema that has a workspaceId, and RolePermission through Role", async () => {
    const plan = await planPurgeSteps(db);
    const deleted = plan.steps.filter((s) => s.kind === "delete").map((s) => s.table);
    const expected = schemaModelsWithWorkspaceId();
    expect(expected.length).toBeGreaterThan(100);
    for (const model of expected) expect(deleted, model).toContain(model);
    expect(deleted).toContain("RolePermission");
    expect(deleted.at(-1)).toBe("Workspace");
    expect(deleted).not.toContain("User");
    const rolePermission = plan.steps.find((s) => s.table === "RolePermission");
    expect(rolePermission?.where).toContain('"Role"');
  });

  it("deletes every table before the tables it points at, except links it clears first", async () => {
    const plan = await planPurgeSteps(db);
    const order = plan.steps.filter((s) => s.kind === "delete").map((s) => s.table);
    const cleared = new Set(plan.steps.filter((s) => s.kind === "clear").map((s) => s.table + "." + s.column));
    const firstClear = plan.steps.findIndex((s) => s.kind === "delete");
    expect(plan.steps.slice(0, firstClear).every((s) => s.kind === "clear")).toBe(true);
    let checked = 0;
    for (const fk of plan.fks) {
      const a = order.indexOf(fk.table);
      const b = order.indexOf(fk.refTable);
      if (a < 0 || b < 0 || fk.table === fk.refTable) continue;
      const clearedHere = fk.columns.some((c) => cleared.has(fk.table + "." + c.name));
      if (!clearedHere) expect(a, fk.table + " before " + fk.refTable).toBeLessThan(b);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(100);
    expect(cleared.has("DeadlineRule.currentVersionId") || cleared.has("DeadlineRuleVersion.ruleId")).toBe(true);
    expect([...cleared].some((c) => c.startsWith("Document.previousVersionId"))).toBe(true);
  });
});
