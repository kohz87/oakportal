import { describe, expect, it } from "vitest";
import { backupModelNames } from "../backup-models";
import { dataEntryName } from "../data-entry-name";
import { encodeNdjson } from "../encode-ndjson";
import { gzipBytes } from "../../../../tests/helpers/old-backup/gzip-bytes";
import { MANIFEST_ENTRY } from "../backup-format";
import { buildTarArchive } from "../../../../tests/helpers/old-backup/build-tar-archive";
import { readRestoreArchive } from "../../../../tests/helpers/old-backup/read-restore-archive";
import { REPLACED_MODELS, MERGE_MODELS } from "./restore-model-sets";

const enc = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

// Backups made before the 2026-12-20 change list the ACRA mirror and its sync state. They must still open, and the mirror is left alone.
const row = (model: string, id: string) => ({ workspaceId: "ws1", id, model });
const OLDER_WITH_ACRA = {
  formatVersion: 1,
  workspaceId: "ws1",
  createdAt: "2026-12-01T00:00:00.000Z",
  schemaMigration: null,
  models: { AcraEntity: 2, AcraSyncState: 1 },
  files: [],
};

describe("the ACRA mirror and backups", () => {
  it("is not carried by a new backup, so a backup never loads the whole register", () => {
    expect(backupModelNames()).not.toContain("AcraEntity");
    expect(backupModelNames()).not.toContain("AcraSyncState");
  });

  it("is never replaced or merged by a restore", () => {
    for (const model of ["AcraEntity", "AcraSyncState"]) {
      expect(REPLACED_MODELS).not.toContain(model);
      expect(MERGE_MODELS).not.toContain(model);
    }
  });

  it("opens an older backup that lists the ACRA models, and skips their rows", async () => {
    const entries = [
      { name: MANIFEST_ENTRY, bytes: enc(OLDER_WITH_ACRA), mtimeSeconds: 0 },
      { name: dataEntryName("AcraEntity"), bytes: encodeNdjson([row("AcraEntity", "a"), row("AcraEntity", "b")]), mtimeSeconds: 0 },
      { name: dataEntryName("AcraSyncState"), bytes: encodeNdjson([row("AcraSyncState", "main")]), mtimeSeconds: 0 },
    ];
    const archive = await readRestoreArchive(gzipBytes(buildTarArchive(entries)), "ws1");
    expect(archive.rows.AcraEntity).toBeUndefined();
    expect(archive.rows.AcraSyncState).toBeUndefined();
    expect(archive.absentModels).not.toContain("AcraEntity");
    expect(archive.absentModels).not.toContain("AcraSyncState");
  });

  // Regression: the archive check let any excluded model through, which included a backup listing earlier backups.
  it("refuses a backup that lists WorkspaceBackup", async () => {
    const entries = [{ name: MANIFEST_ENTRY, bytes: enc({ ...OLDER_WITH_ACRA, models: { WorkspaceBackup: 1 } }), mtimeSeconds: 0 }];
    await expect(readRestoreArchive(gzipBytes(buildTarArchive(entries)), "ws1")).rejects.toThrow("does not know: WorkspaceBackup");
  });

  it("still refuses a model this version does not know", async () => {
    const bytes = enc({ ...OLDER_WITH_ACRA, models: { ZzUnknownModel: 1 } });
    await expect(readRestoreArchive(gzipBytes(buildTarArchive([{ name: MANIFEST_ENTRY, bytes, mtimeSeconds: 0 }])), "ws1")).rejects.toThrow("does not know: ZzUnknownModel");
  });
});
