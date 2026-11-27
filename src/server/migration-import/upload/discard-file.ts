import { rm } from "node:fs/promises";

// Removes a file that failed a check or was never finished. Missing files are fine.
export async function discardFile(path: string): Promise<void> {
  await rm(path, { force: true });
}
