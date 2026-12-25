import { MANIFEST_ENTRY } from "@/lib/backup/backup-format";
import type { BackupManifest } from "@/lib/backup/manifest-schema";
import type { Ctx } from "@/lib/ctx/types";
import { writeWorkspaceArchive } from "@/server/backups/write-workspace-archive";
import { buildTarArchive } from "./build-tar-archive";
import type { TarEntry } from "./tar-entry";

export interface MemoryBackup {
  manifest: BackupManifest;
  dataEntries: TarEntry[];
  // The unpacked archive as backups were laid out before 25 Dec 2026: the manifest first.
  archive: Uint8Array;
}

// What a backup of the workspace would hold, without writing one.
export async function buildBackupInMemory(ctx: Ctx, options: { createdAt: Date; schemaMigration: string | null } = { createdAt: new Date(), schemaMigration: null }): Promise<MemoryBackup> {
  const entries: TarEntry[] = [];
  const { manifest } = await writeWorkspaceArchive(
    ctx,
    {
      add: async (name, _size, body) => {
        const pieces: Uint8Array[] = [];
        for await (const piece of body) pieces.push(piece);
        entries.push({ name, bytes: new Uint8Array(Buffer.concat(pieces)) });
      },
    },
    options,
  );
  const isManifest = (entry: TarEntry) => entry.name === MANIFEST_ENTRY;
  return {
    manifest,
    dataEntries: entries.filter((entry) => entry.name.startsWith("data/")),
    archive: buildTarArchive([...entries.filter(isManifest), ...entries.filter((entry) => !isManifest(entry))]),
  };
}
