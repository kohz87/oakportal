import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Static checks over prisma/schema/*.prisma: rules the schema is meant to keep, read from the schema text itself.
const dir = join(process.cwd(), "prisma", "schema");
const text = readdirSync(dir).filter((f) => f.endsWith(".prisma")).map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
const models = [...text.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)].map((m) => ({ name: m[1]!, body: m[2]! }));
const fields = models.flatMap((m) => m.body.split("\n").map((line) => ({ model: m.name, line: line.trim() })).filter((f) => /^[a-z]\w*\s+\w+/.test(f.line) && !f.line.startsWith("@@")));
const parsed = fields.map((f) => {
  const [name, type] = f.line.split(/\s+/);
  return { model: f.model, name: name!, type: type!.replace(/[?\[\]]/g, ""), line: f.line };
});

describe("prisma schema", () => {
  it("finds the models and fields", () => {
    expect(models.length).toBeGreaterThan(100);
    expect(parsed.length).toBeGreaterThan(1000);
  });

  it("every model that has a workspaceId column has an index or unique key that starts with it, so a scoped query never scans the whole table", () => {
    const unindexed = models
      .filter((m) => /^\s*workspaceId\s+String(\s|$)/m.test(m.body)) // JobRun has an optional workspaceId and is install-wide, so it is not included
      .filter((m) => {
        const keys = [...m.body.matchAll(/^\s*@@(?:index|unique)\(\[([^\]]*)\]/gm)].map((k) => k[1]!.split(",")[0]!.trim().replace(/\(.*$/, ""));
        const inline = /^\s*workspaceId\s.*@(unique|id)/m.test(m.body);
        return !inline && !keys.includes("workspaceId");
      })
      .map((m) => m.name);
    expect(unindexed).toEqual(UNINDEXED_OPEN);
  });

  it("money columns are whole numbers (Int or BigInt) or Decimal, never Float", () => {
    const floats = parsed.filter((f) => f.type === "Float").map((f) => f.model + "." + f.name);
    for (const name of floats) expect(name).not.toMatch(/cents|amount|price|fee|total|rate|balance|cost|tax/i);
  });

  it("every Decimal column states its precision, and every column named in cents is a whole number", () => {
    for (const f of parsed.filter((x) => x.type === "Decimal")) expect(f.line).toMatch(/@db\.Decimal\(\d+,\s*\d+\)/);
    for (const f of parsed.filter((x) => /Cents$/.test(x.name))) expect(["Int", "BigInt"]).toContain(f.type);
  });

  it("share counts are BigInt, as the contracts say", () => {
    for (const f of parsed.filter((x) => /^(shares|numberOfShares|shareCount)$/i.test(x.name))) expect(f.type).toBe("BigInt");
  });

  it("every model has an id column", () => {
    const withoutId = models.filter((m) => !/^\s*id\s.*@id/m.test(m.body) && !/@@id\(/.test(m.body)).map((m) => m.name);
    expect(withoutId).toEqual([]);
  });

  it("no secret-looking column is stored as plain text: names with password, secret or token are hashes, encrypted values or flags", () => {
    const risky = parsed.filter((f) => f.type === "String" && /(password|secret|token|apikey)/i.test(f.name) && !/(hash|encrypted|cipher|expires|used|at|id|count|prefix|last4|preview|kind|type|status|label|name|digest|claim|verifier)/i.test(f.name));
    expect(risky.map((f) => f.model + "." + f.name)).toEqual([]);
  });
});

// Models with a required workspaceId and no index that leads with it. None today; a new one must be added here on purpose.
const UNINDEXED_OPEN: string[] = [];
