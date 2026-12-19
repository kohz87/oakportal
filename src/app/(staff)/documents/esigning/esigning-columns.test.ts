import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// The shape of the e-signing pages: each wizard step is two independent columns (no row pairing cards of different widths), and the
// envelope page has one main and one side column. The rule is about the JSX, so these read the source text: the steps need the whole
// wizard state to render.
const here = __dirname;
const read = (path: string) => readFileSync(join(here, path), "utf8");
const count = (text: string, needle: string) => text.split(needle).length - 1;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("e-signing page columns", () => {
  it("steps 3 to 5 are two independent columns: one row, one main column, one side column", () => {
    for (const step of ["new/_components/StepFields.tsx", "new/_components/StepDelivery.tsx", "new/_components/StepReview.tsx"]) {
      const text = read(step);
      expect({ step, row: text.match(/className="row[ "]/g)?.length ?? 0, main: text.match(/className="[^"]*\bgrow\b/g)?.length ?? 0, side: count(text, 'className="side-col') }).toEqual({
        step,
        row: 1,
        main: 1,
        side: 1,
      });
    }
  });

  it("steps 1 and 2 use WizardColumns once and never pair cards in a row", () => {
    for (const step of ["new/_components/StepSigners.tsx", "new/_components/StepDocuments.tsx"]) {
      const text = read(step);
      expect({ step, columns: count(text, "<WizardColumns") }).toEqual({ step, columns: 1 });
      expect(text).not.toContain("WizardRow");
    }
  });

  it("the envelope page has one main column and one side column", () => {
    const text = read("[id]/page.tsx");
    expect(count(text, 'className="row"')).toBe(1);
    expect(count(text, "grow esg-col")).toBe(1);
    expect(count(text, "side-col")).toBe(1);
  });

  it("no file in the e-signing pages still imports WizardRow", () => {
    const offenders = walk(here)
      .filter((path) => !path.endsWith("esigning-columns.test.ts"))
      .filter((path) => readFileSync(path, "utf8").includes("WizardRow"))
      .map((path) => relative(here, path));
    expect(offenders).toEqual([]);
  });
});
