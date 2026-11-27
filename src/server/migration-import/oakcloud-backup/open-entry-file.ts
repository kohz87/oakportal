import { mkdirSync, openSync } from "node:fs";
import { dirname } from "node:path";

// Creates the entry's file exclusively, so a name that already exists is never overwritten.
export function openEntryFile(target: string): number {
  mkdirSync(dirname(target), { recursive: true });
  return openSync(target, "wx");
}
