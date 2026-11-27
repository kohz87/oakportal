import { describe, expect, it } from "vitest";
import { parseDefaultLiteral } from "../../../scripts/migration/column-map/parse-default-literal";
import { parseMigrationSql } from "../../../scripts/migration/column-map/parse-migration-sql";
import { checkOakcloudSchema } from "../../../scripts/migration/migrate/import/check-oakcloud-schema";
import { createBackupSourcePort } from "../../../scripts/migration/migrate/source/backup/backup-source-port";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../../../scripts/migration/migrate/source/backup/known-oakcloud-migrations";
import { fakeBackupHandle } from "./fake-backup-handle";

const before = (prefix: string): string[] => KNOWN_OAKCLOUD_MIGRATIONS.slice(0, KNOWN_OAKCLOUD_MIGRATIONS.findIndex((name) => name.startsWith(prefix)));

describe("parseDefaultLiteral", () => {
  it("parses JSON defaults, empty arrays and the current time", () => {
    expect(parseDefaultLiteral("'[]'::jsonb")).toEqual([]);
    expect(parseDefaultLiteral("'{}'::jsonb")).toEqual({});
    expect(parseDefaultLiteral("'[\"a\"]'::json")).toEqual(["a"]);
    expect(parseDefaultLiteral("ARRAY[]::TEXT[]")).toEqual([]);
    expect(parseDefaultLiteral("CURRENT_TIMESTAMP")).toEqual({ $now: true });
    expect(parseDefaultLiteral("now()")).toEqual({ $now: true });
    expect(parseDefaultLiteral("'PLAIN'::text")).toBe("PLAIN");
    expect(parseDefaultLiteral("gen_random_uuid()")).toBeUndefined();
  });
});

describe("parseMigrationSql backfills", () => {
  const change = parseMigrationSql(
    [
      'ALTER TABLE "processing_documents" ADD COLUMN "tenant_id" TEXT;',
      'UPDATE "processing_documents" pd SET "tenant_id" = d."tenantId" FROM "documents" d WHERE d."id" = pd."document_id";',
      'ALTER TABLE "processing_documents" ALTER COLUMN "tenant_id" SET NOT NULL;',
      'ALTER TABLE "owners" ADD COLUMN "token" TEXT NOT NULL DEFAULT gen_random_uuid(), ADD COLUMN "note" TEXT;',
    ].join("\n"),
  );
  it("flags a column the migration fills from other data, and a NOT NULL default it cannot evaluate", () => {
    expect(change.backfills).toEqual({ processing_documents: ["tenant_id"] });
    expect(change.unfillable).toEqual({ owners: ["token"] });
  });
});

describe("older backups: blockers instead of silent gaps", () => {
  it("B1: reads a JSON default as JSON, not text", async () => {
    const tables = [{ name: "service_agreements", columns: ["id", "tenant_id"], rows: [{ id: "a1", tenant_id: "tn_1" }] }];
    const source = createBackupSourcePort(fakeBackupHandle(before("20260830140000"), tables));
    const rows = await source.readTable({ table: "service_agreements", columns: ["id", "authorizedRepresentativeSnapshots", "signerContactIds"].map((c) => (c === "id" ? c : c.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase()))), orderBy: ["id"] }).catch((e: Error) => e);
    expect(rows).not.toBeInstanceOf(Error);
    expect(rows).toEqual([{ id: "a1", authorized_representative_snapshots: [], signer_contact_ids: [] }]);
  });

  it("S1: reads an empty-array default as [] and CURRENT_TIMESTAMP as the import time", async () => {
    const tables = [{ name: "esigning_envelopes", columns: ["id"], rows: [{ id: "e1" }] }];
    const source = createBackupSourcePort(fakeBackupHandle(before("20260909000000"), tables));
    expect(await source.readTable({ table: "esigning_envelopes", columns: ["id", "completion_copy_emails"] })).toEqual([{ id: "e1", completion_copy_emails: [] }]);
    const forms = [{ name: "form_submissions", columns: ["id"], rows: [{ id: "f1" }] }];
    const older = createBackupSourcePort(fakeBackupHandle(before("20260310100000"), forms));
    const [row] = await older.readTable({ table: "form_submissions", columns: ["id", "updated_at"] });
    expect(row.updated_at).toBeInstanceOf(Date);
  });

  it("B2: a column a missing migration backfills never feeds a tenant filter", async () => {
    const tables = [{ name: "processing_documents", columns: ["id", "document_id"], rows: [{ id: "p1", document_id: "d1" }] }];
    const source = createBackupSourcePort(fakeBackupHandle(before("20260629080000"), tables));
    await expect(
      source.readTable({ table: "processing_documents", columns: ["id"], tenant: { column: "tenant_id", tenantId: "tn_1", orNull: false } }),
    ).rejects.toThrow(/tenant_id.*workspace/);
  });

  it("S2: blocks a backup whose list leaves out the first update, has a gap, or holds a table a missing update creates", () => {
    const noInit = checkOakcloudSchema(KNOWN_OAKCLOUD_MIGRATIONS.slice(1));
    expect(noInit.ok).toBe(false);
    expect(noInit.inconsistencies.join(" ")).toContain("first Oakcloud update");
    const gap = checkOakcloudSchema(KNOWN_OAKCLOUD_MIGRATIONS.filter((_, i) => i !== 10));
    expect(gap.ok).toBe(false);
    const holds = checkOakcloudSchema(KNOWN_OAKCLOUD_MIGRATIONS.slice(0, -2), undefined, new Map([["document_template_presets", ["id"]]]));
    expect(holds.ok).toBe(false);
    expect(checkOakcloudSchema(KNOWN_OAKCLOUD_MIGRATIONS.slice(0, -2)).ok).toBe(true);
  });

  it("S3: blocks a backup older than the update that creates deadline_rules again", () => {
    const check = checkOakcloudSchema(before("20260817100000"));
    expect(check.ok).toBe(false);
    expect(check.inconsistencies.join(" ")).toContain("table deadline_rules is created again");
  });
});
