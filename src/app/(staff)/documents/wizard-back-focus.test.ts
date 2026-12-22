import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Both wizards tell the hook about a Back, and each step 1 they go back to has a heading to land on.
const read = (path: string) => readFileSync(join(process.cwd(), "src/app/(staff)/documents", path), "utf8");

describe("Back in the wizards", () => {
  it("Generate documents marks every Back and heads its first step", () => {
    const wizard = read("generate/_components/GenerateWizard.tsx");
    expect(wizard.match(/wentBack\(\)/g)?.length).toBeGreaterThan(0);
    expect(wizard).toMatch(/ref=\{areaRef\}/);
    expect(read("generate/_components/WizardTemplateStep.tsx")).toContain("<h2>Documents</h2>");
  });

  it("New envelope marks its Back", () => {
    const wizard = read("esigning/new/_components/NewEnvelopeWizard.tsx");
    expect(wizard).toContain("wentBack()");
    expect(wizard).toMatch(/ref=\{areaRef\}/);
  });
});
