// Lists the unit tests under src that can share one worker process (Vitest "isolate: false"). Loading the app's modules
// is most of what a unit test costs, and a worker that keeps them loaded for its next file is about four times
// cheaper. A file qualifies only when it cannot change anything the next file would see: a .ts file (no DOM) that never
// mocks a module, stubs a global or the clock, spies, writes the environment, or reaches the database or the network.
// Every other test keeps its own fresh worker. Used by vitest.config.mts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { listTestFiles } from "./list-test-files.mjs";

const CHANGES_SHARED_STATE =
  /\bvi\.(mock|doMock|unmock|stubGlobal|stubEnv|useFakeTimers|setSystemTime|spyOn|resetModules|hoisted|importActual|importMock)\b|process\.(env|chdir|exit|on)\b|globalThis|vitest-environment|\bwindow\b|\bdocument\b|db\/client|loadTestDb|\bfetch\b|Date\.now\s*=|Math\.random\s*=|setDefaultResultOrder|@testing-library|mkdtemp|process\.cwd/;

export function sharedWorkerTests(root) {
  const files = listTestFiles(join(root, "src"));
  return files
    .filter((file) => !CHANGES_SHARED_STATE.test(readFileSync(file, "utf8")))
    .map((file) => file.slice(root.length + 1).split("\\").join("/"))
    .sort();
}
