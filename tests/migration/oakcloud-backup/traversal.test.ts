import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { writeOakcloudArchive } from "../../../scripts/migration/fixture/backup/archive-writer";
import { BackupImportError } from "@/server/migration-import/oakcloud-backup/backup-import-error";
import { openOakcloudBackup } from "@/server/migration-import/oakcloud-backup/open-oakcloud-backup";
import { makeScratchDirs } from "./scratch-dir";

const scratchDir = makeScratchDirs();

const PASSWORD = "made-up-backup-password-1";
const HOSTILE_NAMES = [
  "../escape.jsonl",
  "/absolute/escape.jsonl",
  "db/../../escape.jsonl",
  "files/../../escape.pdf",
  "files/a\\b.pdf",
  "db\\tenants.jsonl",
  "files/a/./b.pdf",
  "files/",
  "files/a\x00b.pdf",
  "C:/windows/escape.pdf",
  "other.txt",
  "files/" + "a".repeat(1100),
];

async function refuse(entries: Array<{ name: string; data: Buffer }>): Promise<void> {
  const dir = scratchDir();
  const archive = join(dir, "hostile.oakbackup");
  await writeOakcloudArchive(archive, PASSWORD, entries);
  const staging = join(dir, "staging");
  await expect(openOakcloudBackup(archive, PASSWORD, { stagingRoot: staging })).rejects.toBeInstanceOf(BackupImportError);
  expect(readdirSync(staging)).toStrictEqual([]);
}

describe("oakcloud backup entry names", () => {
  for (const name of HOSTILE_NAMES) {
    it("refuses the entry name " + JSON.stringify(name), async () => {
      await refuse([{ name, data: Buffer.from("made-up bytes") }]);
    });
  }

  it("refuses a repeated entry name", async () => {
    await refuse([
      { name: "db/tenants.jsonl", data: Buffer.from("{}\n") },
      { name: "db/tenants.jsonl", data: Buffer.from("{}\n") },
    ]);
  });
});
