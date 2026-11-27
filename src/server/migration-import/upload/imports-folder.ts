import { resolve } from "node:path";

// STORAGE_PATH/imports. Same root rule as the local disk storage provider. Never built from user input.
export function importsFolder(env: Record<string, string | undefined> = process.env): string {
  return resolve(env.STORAGE_PATH || "./storage", "imports");
}
