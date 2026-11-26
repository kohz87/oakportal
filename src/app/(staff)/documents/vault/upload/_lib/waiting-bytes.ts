import type { PickedFile } from "./add-picked-file";

// The total size of the files still waiting to be sent.
export function waitingBytes(files: PickedFile[]): number {
  return files.filter((item) => item.status === "waiting").reduce((sum, item) => sum + item.size, 0);
}
