import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { openOakcloudBackup } from "@/server/migration-import/oakcloud-backup/open-oakcloud-backup";
import { makeScratchDirs } from "./scratch-dir";
import { SYNTHETIC_FILE_BYTES, SYNTHETIC_FILE_KEY, SYNTHETIC_ROWS, writeSyntheticBackup } from "./synthetic-backup";

const scratchDir = makeScratchDirs();

const PASSWORD = "made-up-backup-password-1";

describe("oakcloud backup round trip", () => {
  it("reads back the manifest, the table rows and the stored file, then removes staging", async () => {
    const dir = scratchDir();
    const archive = join(dir, "sample.oakbackup");
    const staging = join(dir, "staging");
    await writeSyntheticBackup(archive, PASSWORD);

    const handle = await openOakcloudBackup(archive, PASSWORD, { stagingRoot: staging });
    try {
      expect(handle.manifest.format).toBe("oakcloud-full-backup");
      expect(handle.manifest.formatVersion).toBe(1);
      const rows: Record<string, unknown>[] = [];
      for await (const row of handle.readTableRows("tenants")) rows.push(row);
      expect(rows).toStrictEqual(SYNTHETIC_ROWS);
      expect(Buffer.from(await handle.readFileBytes(SYNTHETIC_FILE_KEY))).toStrictEqual(SYNTHETIC_FILE_BYTES);
    } finally {
      await handle.dispose();
    }
    expect(readdirSync(staging)).toStrictEqual([]);
  });

  it("refuses a table or file key that the manifest does not list", async () => {
    const dir = scratchDir();
    const archive = join(dir, "sample.oakbackup");
    await writeSyntheticBackup(archive, PASSWORD);
    const handle = await openOakcloudBackup(archive, PASSWORD, { stagingRoot: join(dir, "staging") });
    try {
      const readMissing = async () => handle.readTableRows("users").next();
      await expect(readMissing()).rejects.toThrow("no table");
      await expect(handle.readFileBytes("tn_1/not-listed.pdf")).rejects.toThrow("no stored file");
    } finally {
      await handle.dispose();
    }
  });
});
