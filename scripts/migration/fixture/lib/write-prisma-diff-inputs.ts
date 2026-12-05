import { copyFile, mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { TMP_DIR } from "./fixture-paths";

/** Oakcloud's schema is only read and copied here. Its code is never run. */
export const OAKCLOUD_SCHEMA_SOURCE =
  process.env.OAKCLOUD_SCHEMA_PATH ?? join(homedir(), "oaktree/oakcloud/prisma/schema.prisma");

/** Copies the schema into the git-ignored .tmp folder and returns the copy's path. */
export async function writeDiffInputs(): Promise<string> {
  await mkdir(TMP_DIR, { recursive: true });
  const schemaCopy = join(TMP_DIR, "oakcloud-schema.prisma");
  await copyFile(OAKCLOUD_SCHEMA_SOURCE, schemaCopy);
  return schemaCopy;
}
