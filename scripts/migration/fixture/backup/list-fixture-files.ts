import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { contentTypeFor } from "./content-type-for";
import { walkFiles } from "./walk-files";

export interface FixtureFile {
  key: string;
  path: string;
  size: number;
  contentType: string;
  sha256: string;
}

// The fixture's uploads as stored files: key = the storage key (path under the uploads root), as Oakcloud records it.
export function listFixtureFiles(uploadRoot: string): FixtureFile[] {
  return walkFiles(uploadRoot).map((key) => {
    const path = join(uploadRoot, key);
    const bytes = readFileSync(path);
    return {
      key,
      path,
      size: statSync(path).size,
      contentType: contentTypeFor(key),
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  });
}
