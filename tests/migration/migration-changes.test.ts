import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listMigrationNames } from "../../scripts/migration/column-map/list-migration-names";
import { countUnparsedUpdates } from "../../scripts/migration/column-map/find-unparsed-updates";
import { parseMigrationSql } from "../../scripts/migration/column-map/parse-migration-sql";
import { readMigrationChanges } from "../../scripts/migration/column-map/read-migration-changes";
import { renderMigrationChanges } from "../../scripts/migration/column-map/render-migration-changes";
import { createGapPlan } from "../../scripts/migration/migrate/source/backup/create-gap-plan";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../../scripts/migration/migrate/source/backup/known-oakcloud-migrations";
import { MIGRATION_CHANGES } from "../../scripts/migration/migrate/source/backup/migration-changes";
import { SOURCE_COLUMN_KINDS } from "../../scripts/migration/migrate/source/backup/source-column-types";

const SQL = [
  "-- Rollback (manual): DROP TABLE \"ignored_in_comment\"; ALTER TABLE \"widgets\" DROP COLUMN \"gone\";",
  "/* ALTER TABLE \"widgets\" ADD COLUMN \"also_ignored\" TEXT; */",
  'CREATE TABLE "widgets" ("id" TEXT NOT NULL, "name" VARCHAR(10), CONSTRAINT "widgets_pkey" PRIMARY KEY ("id"));',
  'CREATE TABLE IF NOT EXISTS "public"."gadgets" ("id" TEXT NOT NULL);',
  'ALTER TABLE "widgets" ADD COLUMN "after_create" TEXT;',
  'ALTER TABLE "owners"',
  '  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,',
  '  ADD COLUMN IF NOT EXISTS "label" TEXT,',
  "  ADD COLUMN \"kind\" TEXT NOT NULL DEFAULT 'PLAIN'::text,",
  '  ADD COLUMN "enabled" BOOLEAN NOT NULL DEFAULT false,',
  '  ADD COLUMN "seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,',
  '  DROP COLUMN IF EXISTS "old_flag";',
  'ALTER TABLE "owners" RENAME COLUMN "nick" TO "nickname";',
  'ALTER TABLE "owners" RENAME CONSTRAINT "a" TO "b";',
  'ALTER TABLE "old_things" RENAME TO "things";',
  'DROP TABLE IF EXISTS "public"."retired" CASCADE;',
  'CREATE INDEX "owners_idx" ON "owners"("label");',
].join("\n");

describe("parseMigrationSql", () => {
  const change = parseMigrationSql(SQL);

  it("records created tables, with or without a schema prefix, and ignores comments", () => {
    expect(change.createsTables).toEqual(["widgets", "gadgets"]);
    expect(JSON.stringify(change)).not.toContain("ignored");
    expect(JSON.stringify(change)).not.toContain("also_ignored");
  });

  it("records added columns with their plain defaults, not those of a table created in the same migration", () => {
    expect(change.addsColumns).toEqual({
      owners: { version: 1, label: null, kind: "PLAIN", enabled: false, seen_at: { $now: true } },
    });
  });

  it("records renames and drops", () => {
    expect(change.renamesColumns).toEqual([{ table: "owners", from: "nick", to: "nickname" }]);
    expect(change.renamesTables).toEqual([{ from: "old_things", to: "things" }]);
    expect(change.dropsColumns).toEqual({ owners: ["old_flag"] });
    expect(change.dropsTables).toEqual(["retired"]);
  });
});

describe("the checked-in migration changes", () => {
  it("name the table and the column of the last two Oakcloud migrations", () => {
    expect(MIGRATION_CHANGES["20261119130000_document_template_presets"].createsTables).toEqual([
      "document_template_presets",
      "document_template_preset_items",
    ]);
    expect(MIGRATION_CHANGES["20261119143000_document_template_preset_version"].addsColumns).toEqual({
      document_template_presets: { version: 1 },
    });
  });

  it("only name migrations in the known list", () => {
    for (const name of Object.keys(MIGRATION_CHANGES)) expect(KNOWN_OAKCLOUD_MIGRATIONS).toContain(name);
  });

  it("explain every table of the column map when replayed from the first migration (no parser gaps)", () => {
    const plan = createGapPlan(KNOWN_OAKCLOUD_MIGRATIONS);
    const unexplained = Object.keys(SOURCE_COLUMN_KINDS).filter((table) => plan.trace(table, null).tableCreatedBy === null);
    expect(unexplained).toEqual([]);
  });

  it("follow a renamed table and column back to their older names", () => {
    const plan = createGapPlan(KNOWN_OAKCLOUD_MIGRATIONS);
    expect(plan.trace("workspace_connector_access", "workspaceId")).toMatchObject({ table: "tenant_connector_access", column: "tenantId" });
  });
});

// Reads Oakcloud's migration folder (read only) when it is on this machine.
const OAKCLOUD_MIGRATIONS = join(process.cwd(), "..", "..", "oakcloud", "prisma", "migrations");
describe.skipIf(!existsSync(OAKCLOUD_MIGRATIONS))("the checked-in migration-changes.ts", () => {
  it("is what Oakcloud's migration folders generate", () => {
    const fresh = renderMigrationChanges(readMigrationChanges(OAKCLOUD_MIGRATIONS, listMigrationNames(OAKCLOUD_MIGRATIONS)));
    const path = join(process.cwd(), "scripts/migration/migrate/source/backup/migration-changes.ts");
    expect(readFileSync(path, "utf8")).toBe(fresh);
  });
});

describe("backfill detection reads every UPDATE form", () => {
  const backfills = (updateSql: string) =>
    parseMigrationSql('ALTER TABLE "widgets" ADD COLUMN "label" TEXT NOT NULL DEFAULT \'x\';\n' + updateSql).backfills;

  it("sees a quoted, an unquoted and a schema-qualified table", () => {
    expect(backfills('UPDATE "widgets" SET "label" = \'a\';')).toEqual({ widgets: ["label"] });
    expect(backfills("UPDATE widgets SET label = 'a';")).toEqual({ widgets: ["label"] });
    expect(backfills('UPDATE "public"."widgets" SET "label" = \'a\';')).toEqual({ widgets: ["label"] });
    expect(backfills("UPDATE public.widgets w SET label = 'a' WHERE w.id = '1';")).toEqual({ widgets: ["label"] });
  });

  it("sees an UPDATE that follows a WITH clause", () => {
    expect(backfills('WITH ranked AS (SELECT "id" FROM "widgets")\nUPDATE "widgets" AS w SET "label" = \'a\' FROM ranked WHERE w."id" = ranked."id";')).toEqual({ widgets: ["label"] });
  });

  it("lists an UPDATE it cannot read, such as one inside a DO block", () => {
    expect(countUnparsedUpdates("DO $$ BEGIN UPDATE widgets SET label = 'a'; END $$;")).toBe(1);
    expect(countUnparsedUpdates("UPDATE widgets SET label = 'a';")).toBe(0);
  });
});
