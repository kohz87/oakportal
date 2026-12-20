import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The codemap must not call a job "not registered" when register-core-jobs.ts registers it.
const root = process.cwd();
const register = readFileSync(join(root, "src/lib/jobs/register-core-jobs.ts"), "utf8");
const codemap = readFileSync(join(root, "docs/codemap/lib.md"), "utf8");

// Each job is registered as registerJob("<name>", ...) in the core registry.
function registeredNames(source: string): string[] {
  return Array.from(source.matchAll(/registerJob\(\s*"([^"]+)"/g), (match) => match[1]!);
}

describe("codemap job lines", () => {
  const names = registeredNames(register);

  it("finds the registered jobs", () => {
    expect(names.length).toBeGreaterThan(0);
  });

  it("does not mark a registered job as not registered", () => {
    for (const name of names) {
      const line = codemap.split("\n").find((text) => text.includes(name));
      if (line) expect(line).not.toContain("(not registered)");
    }
  });

  it("names the document-request reminders and bin-purge jobs as registered", () => {
    expect(names).toContain("document-request-reminders");
    expect(names).toContain("bin-purge");
  });
});
