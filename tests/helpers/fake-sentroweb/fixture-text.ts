import { readFileSync } from "node:fs";
import { join } from "node:path";

// A recorded page or answer of Sentroweb, with made-up names.
export function fixtureText(name: string): string {
  return readFileSync(join(import.meta.dirname, "fixtures", name), "utf8");
}
