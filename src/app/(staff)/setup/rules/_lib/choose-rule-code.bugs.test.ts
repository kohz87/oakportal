import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chooseRuleCode } from "./choose-rule-code";
import { deriveRuleCode } from "./derive-rule-code";

// Bug (f7a9bc99): a rule code made from a name could take a preset's code or one already in use.
const names = fc.array(fc.constantFrom("eci", "form", "c", "annual", "return", "levy", "x".repeat(40)), { minLength: 1, maxLength: 5 }).map((w) => w.join(" "));
const codes = fc.array(names.map(deriveRuleCode), { maxLength: 6 });

describe("chooseRuleCode", () => {
  it("always picks a code that no rule and no preset uses, within 100 characters", () => {
    fc.assert(
      fc.property(names, codes, codes, (name, existing, presets) => {
        const choice = chooseRuleCode({ typed: "", derived: deriveRuleCode(name), existing: new Set(existing), presets: new Set(presets) });
        expect("code" in choice).toBe(true);
        if ("code" in choice) {
          expect(existing).not.toContain(choice.code);
          expect(presets).not.toContain(choice.code);
          expect(choice.code.length).toBeLessThanOrEqual(100);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("refuses a typed code that a preset or a rule already uses, in any case", () => {
    fc.assert(
      fc.property(names, fc.boolean(), (name, lower) => {
        const code = deriveRuleCode(name);
        const typed = lower ? code.toLowerCase() : code;
        expect(chooseRuleCode({ typed, derived: "", existing: new Set(), presets: new Set([code]) })).toHaveProperty("conflict");
        expect(chooseRuleCode({ typed: code, derived: "", existing: new Set([code]), presets: new Set() })).toHaveProperty("conflict");
      }),
    );
  });
});
