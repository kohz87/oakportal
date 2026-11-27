import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildColumnMap } from "../../scripts/migration/column-map/build-column-map";
import { renderColumnMap } from "../../scripts/migration/column-map/render-column-map";
import { SOURCE_COLUMN_KINDS } from "../../scripts/migration/migrate/source/backup/source-column-types";

const SCHEMA = [
  "enum Colour {",
  "  RED",
  "  GREEN",
  "}",
  "model Widget {",
  "  id String @id",
  "  count Int",
  "  big BigInt?",
  "  price Decimal @db.Decimal(12, 2)",
  "  day DateTime @db.Date",
  "  at DateTime",
  "  tags String[]",
  "  colour Colour",
  "  colours Colour[]",
  "  data Json?",
  "  ownerId String @map(\"owner_id\")",
  "  owner Owner @relation(fields: [ownerId], references: [id])",
  "  @@map(\"widgets\")",
  "}",
  "model Owner {",
  "  id String @id",
  "  widgets Widget[]",
  "}",
  "model SystemBackup {",
  "  id String @id",
  "  @@map(\"system_backups\")",
  "}",
].join("\n");

describe("buildColumnMap", () => {
  it("maps names, kinds and skips relations and the tables Oakcloud leaves out of a backup", () => {
    const map = buildColumnMap(SCHEMA);
    expect(Object.keys(map)).toEqual(["Owner", "widgets"]);
    expect(map.widgets).toEqual({
      id: "text", count: "int", big: "bigint", price: "numeric", day: "date", at: "timestamp",
      tags: "textArray", colour: "text", colours: "enumArray", data: "json", owner_id: "text",
    });
  });

  it("fails on a type it does not know instead of guessing", () => {
    expect(() => buildColumnMap("model A {\n  id String @id\n  x Mystery\n}")).toThrow(/No backup kind for type Mystery/);
    expect(() => buildColumnMap("model A {\n  id String @id\n  x Unsupported(\"vector\")\n}")).toThrow(/No backup kind/);
  });

  it("renders a file that names its generator", () => {
    expect(renderColumnMap(buildColumnMap(SCHEMA))).toContain("generate-column-map.ts");
  });
});

// Reads Oakcloud's schema from its prisma folder (read only) when that folder is on this machine.
const OAKCLOUD_PRISMA = join(process.cwd(), "..", "..", "oakcloud", "prisma");
describe.skipIf(!existsSync(join(OAKCLOUD_PRISMA, "schema.prisma")))("the checked-in column map", () => {
  it("is what Oakcloud's current schema generates", () => {
    const fresh = buildColumnMap(readFileSync(join(OAKCLOUD_PRISMA, "schema.prisma"), "utf8"));
    expect(SOURCE_COLUMN_KINDS).toEqual(fresh);
  });
});
