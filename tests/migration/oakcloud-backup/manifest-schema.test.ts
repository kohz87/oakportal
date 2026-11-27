import { describe, expect, it } from "vitest";
import { BackupImportError } from "@/server/migration-import/oakcloud-backup/backup-import-error";
import { checkManifestFormat } from "@/server/migration-import/oakcloud-backup/check-manifest-format";
import { fullBackupManifestSchema } from "@/server/migration-import/oakcloud-backup/manifest-schema";
import { syntheticManifestInput } from "./synthetic-manifest-input";

function validManifest(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(syntheticManifestInput().manifest)) as Record<string, unknown>;
}

describe("FullBackupManifest schema", () => {
  it("accepts a manifest in Oakcloud's format 1", () => {
    expect(fullBackupManifestSchema.safeParse(validManifest()).success).toBe(true);
  });

  it("refuses another format name or version", () => {
    expect(fullBackupManifestSchema.safeParse({ ...validManifest(), format: "other" }).success).toBe(false);
    expect(fullBackupManifestSchema.safeParse({ ...validManifest(), formatVersion: 2 }).success).toBe(false);
    expect(() => checkManifestFormat({ ...validManifest(), formatVersion: 2 })).toThrow(/newer version/);
    expect(() => checkManifestFormat({ ...validManifest(), format: "other" })).toThrow(/not an Oakcloud full backup/);
  });

  it("refuses an unsafe stored-file key, a bad table name and a malformed checksum", () => {
    const manifest = validManifest() as { files: Array<Record<string, unknown>>; tables: Array<Record<string, unknown>> };
    const badKey = { ...manifest, files: [{ ...manifest.files[0], key: "../escape.pdf" }] };
    const badTable = { ...manifest, tables: [{ ...manifest.tables[0], name: "tenants; drop" }] };
    const badSum = { ...manifest, files: [{ ...manifest.files[0], sha256: "ABC" }] };
    expect(fullBackupManifestSchema.safeParse(badKey).success).toBe(false);
    expect(fullBackupManifestSchema.safeParse(badTable).success).toBe(false);
    expect(fullBackupManifestSchema.safeParse(badSum).success).toBe(false);
  });

  it("refuses a value that is not an object", () => {
    expect(() => checkManifestFormat("manifest")).toThrow(BackupImportError);
  });
});
