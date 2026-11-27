import { writeOakcloudArchive } from "../../../scripts/migration/fixture/backup/archive-writer";
import { syntheticManifestInput } from "./synthetic-manifest-input";
import { SYNTHETIC_FILE_BYTES, SYNTHETIC_FILE_KEY } from "./synthetic-constants";
export { SYNTHETIC_FILE_BYTES, SYNTHETIC_FILE_KEY, SYNTHETIC_ROWS } from "./synthetic-constants";


// Writes a small valid archive in Oakcloud's layout: db/tenants.jsonl, files/<key>, then manifest.json last.
export async function writeSyntheticBackup(path: string, password: string): Promise<void> {
  const input = syntheticManifestInput();
  await writeOakcloudArchive(path, password, [
    { name: "db/tenants.jsonl", data: input.tableBytes },
    { name: "files/" + SYNTHETIC_FILE_KEY, data: SYNTHETIC_FILE_BYTES },
    { name: "manifest.json", data: Buffer.from(JSON.stringify(input.manifest)) },
  ]);
}
