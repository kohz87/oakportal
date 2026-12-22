import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BackupImportError } from "@/server/migration-import/oakcloud-backup/backup-import-error";
import { openOakcloudBackup } from "@/server/migration-import/oakcloud-backup/open-oakcloud-backup";
import { makeScratchDirs } from "./scratch-dir";
import { writeSyntheticBackup } from "./synthetic-backup";

const scratchDir = makeScratchDirs();

const PASSWORD = "made-up-backup-password-1";

async function archiveWith(mutate: (bytes: Buffer) => void): Promise<{ archive: string; staging: string }> {
  const dir = scratchDir();
  const original = join(dir, "original.oakbackup");
  await writeSyntheticBackup(original, PASSWORD);
  const bytes = readFileSync(original);
  mutate(bytes);
  const archive = join(dir, "changed.oakbackup");
  writeFileSync(archive, bytes);
  const staging = join(dir, "staging");
  mkdirSync(staging);
  return { archive, staging };
}

async function expectRefused(archive: string, staging: string, password: string, message: RegExp): Promise<void> {
  await expect(openOakcloudBackup(archive, password, { stagingRoot: staging })).rejects.toThrow(message);
  expect(readdirSync(staging)).toStrictEqual([]);
}

describe("oakcloud backup refusals", () => {
  it("refuses a wrong password and leaves no staging folder", async () => {
    const { archive, staging } = await archiveWith(() => undefined);
    await expectRefused(archive, staging, "not-the-password-0000", /Wrong backup password/);
  });

  it("refuses a flipped ciphertext byte and removes the staging folder", async () => {
    const { archive, staging } = await archiveWith((bytes) => {
      bytes[bytes.length - 40] ^= 0x01;
    });
    await expectRefused(archive, staging, PASSWORD, /Wrong backup password, or the backup file is damaged/);
  });

  it("refuses a flipped tag byte", async () => {
    const { archive, staging } = await archiveWith((bytes) => {
      bytes[bytes.length - 1] ^= 0x01;
    });
    await expectRefused(archive, staging, PASSWORD, /damaged/);
  });

  it("refuses a flipped salt byte", async () => {
    const { archive, staging } = await archiveWith((bytes) => {
      bytes[9] ^= 0x01;
    });
    await expectRefused(archive, staging, PASSWORD, /damaged/);
  });

  it("refuses a wrong magic and a newer format version", async () => {
    const magic = await archiveWith((bytes) => {
      bytes[0] = 0x58;
    });
    await expectRefused(magic.archive, magic.staging, PASSWORD, /not an Oakcloud backup file/);
    const newer = await archiveWith((bytes) => {
      bytes[8] = 2;
    });
    await expectRefused(newer.archive, newer.staging, PASSWORD, /newer version of Oakcloud/);
  });

  it("refuses a truncated file", async () => {
    const dir = scratchDir();
    const archive = join(dir, "short.oakbackup");
    writeFileSync(archive, Buffer.alloc(20));
    const staging = join(dir, "staging");
    await expect(openOakcloudBackup(archive, PASSWORD, { stagingRoot: staging })).rejects.toBeInstanceOf(BackupImportError);
  });

  it("refuses an import over the size limit and removes the staging folder", async () => {
    const dir = scratchDir();
    const archive = join(dir, "sample.oakbackup");
    await writeSyntheticBackup(archive, PASSWORD);
    const staging = join(dir, "staging");
    await expect(openOakcloudBackup(archive, PASSWORD, { stagingRoot: staging, maxBytes: 16 })).rejects.toThrow(
      /OAKCLOUD_IMPORT_MAX_BYTES/,
    );
    expect(readdirSync(staging)).toStrictEqual([]);
  });
});
