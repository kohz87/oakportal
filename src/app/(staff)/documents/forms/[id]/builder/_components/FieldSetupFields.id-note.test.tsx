import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "src/app/(staff)/documents/forms/[id]/builder/_components/FieldSetupFields.tsx"), "utf8");

describe("the ID number note in question setup", () => {
  it("has its own heading, so it does not read as part of the help tooltip switch", () => {
    expect(source).toMatch(/<SectionLabel>ID number<\/SectionLabel>\s*<p className="foot-note">\s*Someone returning/);
  });
});
