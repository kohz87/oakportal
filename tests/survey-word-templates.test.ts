import { describe, expect, it } from "vitest";
import { wordSample } from "./helpers/word-sample";
import { surveyWordTemplates } from "../scripts/dev/lib/survey-word-templates";

const W = wordSample();

describe("surveyWordTemplates", () => {
  it("counts tags and report codes, and prints no wording", async () => {
    const one = await W.file(W.p(W.run("Secretwording ") + W.field("company.name") + W.field("Secret name of a person")) + W.when("Secretcondition", W.text("Secrettoo")), { Secretcondition: { field: "custom.x", operator: "truthy" } });
    const text = await surveyWordTemplates([async () => one, async () => one, async () => new Uint8Array([1])]);
    expect(text).toContain("3 files");
    expect(text).toContain("File 3: could not be read");
    expect(text).toContain("  2  company.name");
    expect(text).toContain("  2  oakdoc.condition");
    expect(text).toContain("  2  (other)");
    expect(text).not.toMatch(/secret/i);
  });
});
