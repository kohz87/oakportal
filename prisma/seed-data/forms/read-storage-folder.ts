// The folder the upload file is written to: always --storage <folder>. STORAGE_PATH alone is not enough (the env file can
// point it inside this checkout), and a folder inside the checkout is refused, so the file always lands where the demo app reads.
import { relative, resolve } from "node:path";

export function readStorageFolder(args: string[], cwd: string = process.cwd()): string {
  const at = args.indexOf("--storage");
  const given = at >= 0 ? args[at + 1] : undefined;
  if (!given || given.startsWith("--")) {
    throw new Error("Pass --storage <the demo app's storage folder>. Without it the upload could be written next to this checkout.");
  }
  const folder = resolve(given);
  const inside = relative(resolve(cwd), folder);
  if (inside === "" || (!inside.startsWith("..") && !inside.startsWith("/"))) {
    throw new Error("The storage folder is inside this checkout; pass the demo app's own storage folder.");
  }
  process.env.STORAGE_PATH = folder;
  return folder;
}
