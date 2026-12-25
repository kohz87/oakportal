import { describe, expect, it } from "vitest";
import { MANIFEST_ENTRY } from "../backup-format";
import { gzipBytes } from "../../../../tests/helpers/old-backup/gzip-bytes";
import { manifestSchema } from "../manifest-schema";
import { buildTarArchive } from "../../../../tests/helpers/old-backup/build-tar-archive";
import { readRestoreArchive } from "../../../../tests/helpers/old-backup/read-restore-archive";

// A backup made before template files were carried has neither list in its manifest.
const OLDER = { formatVersion: 1, workspaceId: "ws1", createdAt: "2026-11-01T00:00:00.000Z", schemaMigration: null, models: {}, files: [] };

describe("a backup from before template files were carried", () => {
  it("reads as having none", () => {
    const parsed = manifestSchema.parse(OLDER);
    expect(parsed.templateFiles).toEqual([]);
    expect(parsed.missingTemplateFiles).toEqual([]);
  });

  it("restores without template files", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify(OLDER));
    const archive = await readRestoreArchive(gzipBytes(buildTarArchive([{ name: MANIFEST_ENTRY, bytes, mtimeSeconds: 0 }])), "ws1");
    expect(archive.templateFiles.size).toBe(0);
  });
});
