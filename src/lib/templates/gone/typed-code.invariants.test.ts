import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/lib/templates/escape-html";
import { fieldValueProblem } from "../fields/field-value-problem";
import { findMissingNotices } from "./find-missing-notices";
import { typedCodeProblem } from "./typed-code-problem";

const piece = fc.constantFrom("{{> zz-bank}}", "{{>zz}}", "{{&gt; zz}}", "[missing section: annex B]", "[missing partial: zz]", "{{", "}}", ">", "{", "[missing", "]", "ZZ words", " ", "{{company.name}}", "\u{2060}", "S$1,000");

describe("a code typed as an answer", () => {
  it("is refused exactly when a paper that prints it could not be finalised", () => {
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 6 }).map((all) => all.join("")), (answer) => {
        expect(typedCodeProblem(answer) !== null).toBe(findMissingNotices("<p>" + escapeHtml(answer) + "</p>").length > 0);
      }),
      { numRuns: 1000 },
    );
  });

  it("is refused in a question of any type, also one that was only guessed", () => {
    for (const source of ["set", "stored", "inferred"] as const) {
      expect(fieldValueProblem({ key: "custom.bank", label: "Bank", type: "text", choices: [], source }, "use {{> bank}} here")).toBe("“{{> bank}}” would print as it stands. Write the words you want instead.");
      expect(fieldValueProblem({ key: "custom.bank", label: "Bank", type: "text", choices: [], source }, "ZZ {{field}} [1]")).toBeNull();
    }
  });
});
