import type { ModuleResult } from "../context/types";

export function emptyResult(module: string): ModuleResult {
  return { module, read: 0, written: 0, skipped: 0, warnings: [], tables: {} };
}
