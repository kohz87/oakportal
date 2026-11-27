import { rename } from "node:fs/promises";

// Moves a fully written and checked part file to its final name in the same folder.
export async function finalizePartFile(partPath: string, finalPath: string): Promise<void> {
  await rename(partPath, finalPath);
}
