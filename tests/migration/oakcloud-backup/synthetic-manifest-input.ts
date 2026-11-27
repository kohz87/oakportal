import { createHash } from "node:crypto";
import { buildBackupManifest } from "../../../scripts/migration/fixture/backup/build-backup-manifest";
import { SYNTHETIC_FILE_BYTES, SYNTHETIC_FILE_KEY, SYNTHETIC_ROWS } from "./synthetic-constants";

// The manifest and table bytes of the synthetic backup.
export function syntheticManifestInput() {
  const tableBytes = Buffer.from(SYNTHETIC_ROWS.map((row) => JSON.stringify(row)).join("\n") + "\n");
  return {
    tableBytes,
    manifest: buildBackupManifest({
      backupId: "test-backup-1",
      name: "Test backup",
      createdAt: "2026-11-27T00:00:00.000Z",
      migrations: [],
      workspaces: [{ id: "tn_1", name: "Kopi Lane Holdings" }],
      tables: [{ name: "tenants", columns: ["id", "name", "slug"], rows: SYNTHETIC_ROWS.length }],
      files: [
        {
          key: SYNTHETIC_FILE_KEY,
          size: SYNTHETIC_FILE_BYTES.length,
          contentType: "application/pdf",
          sha256: createHash("sha256").update(SYNTHETIC_FILE_BYTES).digest("hex"),
        },
      ],
      lockedSecrets: 0,
    }),
  };
}

