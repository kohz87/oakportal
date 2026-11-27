import { join } from "node:path";
import { importsFolder } from "../upload/imports-folder";

// Where the engine extracts one run. Inside the imports folder, removed when the run ends.
export function stagingFolderFor(importId: string): string {
  return join(importsFolder(), "staging", importId);
}
