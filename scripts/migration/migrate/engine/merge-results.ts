import type { ModuleResult } from "../context/types";

// Combines the results of the parts of one module into one result.
export function mergeResults(module: string, parts: ModuleResult[]): ModuleResult {
  return {
    module,
    read: parts.reduce((sum, p) => sum + p.read, 0),
    written: parts.reduce((sum, p) => sum + p.written, 0),
    skipped: parts.reduce((sum, p) => sum + p.skipped, 0),
    warnings: parts.flatMap((p) => p.warnings),
    tables: Object.assign({}, ...parts.map((p) => p.tables)),
  };
}
