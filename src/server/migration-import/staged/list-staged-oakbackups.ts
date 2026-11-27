import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { importsFolder } from "../upload/imports-folder";
import type { Ctx } from "@/lib/ctx/types";
import { isStagedFileName } from "./is-staged-file-name";

export type StagedOakbackup = { name: string; sizeBytes: number };

// The .oakbackup files already in STORAGE_PATH/imports, by name and size, for copying in by hand. Regular files only.
export async function listStagedOakbackups(ctx: Ctx): Promise<StagedOakbackup[]> {
  await assertOakcloudImportAccess(ctx);
  const folder = importsFolder();
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  const names = entries.filter((entry) => entry.isFile() && isStagedFileName(entry.name)).map((entry) => entry.name);
  const listed = await Promise.all(
    names.map(async (name) => ({ name, sizeBytes: (await stat(join(folder, name))).size })),
  );
  return listed.sort((a, b) => a.name.localeCompare(b.name));
}
