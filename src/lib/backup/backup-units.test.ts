import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { assertBackupFits, BACKUP_FILE_MAX_BYTES } from "./assert-backup-fits";
import { backupFileName } from "./backup-file-name";
import { backupModelNames } from "./backup-models";
import { buildManifest } from "./build-manifest";
import { encodeNdjson } from "./encode-ndjson";
import { formatBytes } from "./format-bytes";
import { encodeJsonBytes } from "./encode-json-bytes";
import { readBackupManifest } from "./read-backup-manifest";
import { entriesOf } from "../../../tests/helpers/old-backup/entries-of";
import { buildTarArchive } from "../../../tests/helpers/old-backup/build-tar-archive";

describe("backup helpers", () => {
  it("formats sizes for the screen", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(3482)).toBe("3.4 KB");
    expect(formatBytes(226 * 1024 * 1024)).toBe("226 MB");
    expect(formatBytes(BigInt(1_300_000_000))).toBe("1.2 GB");
    expect(() => formatBytes(-1)).toThrow(RangeError);
  });

  it("refuses a backup file above the largest size that can be kept, and says what to do", () => {
    expect(() => assertBackupFits(BACKUP_FILE_MAX_BYTES)).not.toThrow();
    expect(() => assertBackupFits(BACKUP_FILE_MAX_BYTES + 1)).toThrow("This workspace is too large for one backup file: it passed 2 GB. Back up the database and the storage folder on the server instead");
  });

  it("writes one JSON object per line and writes BigInt as text", () => {
    const bytes = encodeNdjson([{ id: "a", sizeBytes: BigInt(12) }, { id: "b", sizeBytes: BigInt(0) }]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toBe('{"id":"a","sizeBytes":"12"}\n{"id":"b","sizeBytes":"0"}\n');
  });

  it("names the download with the UTC time it was taken", () => {
    expect(backupFileName(new Date("2026-11-27T04:05:06Z"))).toBe("oakportal-workspace-20261127T040506.tar.gz");
  });

  it("leaves out the ACRA mirror and its sync state", () => {
    expect(backupModelNames()).not.toContain("AcraEntity");
    expect(backupModelNames()).not.toContain("AcraSyncState");
  });

  it("leaves out WorkspaceBackup and keeps the other workspace models", () => {
    const names = backupModelNames();
    expect(names).not.toContain("WorkspaceBackup");
    expect(names).toContain("Connector");
    expect(names).toContain("StoredFile");
    expect(new Set(names).size).toBe(names.length);
  });

  it("reads back the manifest of a backup file", async () => {
    const manifest = buildManifest({
      workspaceId: "wsKopiLane",
      createdAt: new Date("2026-11-27T04:00:00Z"),
      schemaMigration: "20261127160000_connector_types",
      models: { Connector: 2 },
      files: [],
    });
    const archive = buildTarArchive([{ name: "manifest.json", bytes: encodeJsonBytes(manifest) }]);
    const read = await readBackupManifest(entriesOf(gzipSync(archive)));
    expect(read.workspaceId).toBe("wsKopiLane");
    expect(read.models.Connector).toBe(2);
  });

  it("refuses bytes that are not a backup", async () => {
    await expect(readBackupManifest(entriesOf(new Uint8Array([1, 2, 3])))).rejects.toThrow();
    const archive = buildTarArchive([{ name: "other.txt", bytes: new Uint8Array([1]) }]);
    await expect(readBackupManifest(entriesOf(gzipSync(archive)))).rejects.toThrow("Backup has no manifest.");
  });
});
