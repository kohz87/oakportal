import { mkdir, mkdtemp } from "node:fs/promises";
import { join } from "node:path";

export async function makeStagingDir(stagingRoot: string): Promise<string> {
  await mkdir(stagingRoot, { recursive: true });
  return mkdtemp(join(stagingRoot, "oakcloud-import-"));
}
