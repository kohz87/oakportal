// Every choice problem has one plain sentence, with no code names or underscores showing to staff.
import { describe, expect, it } from "vitest";
import type { OptionProblem } from "@/server/forms/list-field-option-problems";
import { optionProblemText } from "@/server/forms/option-problem-text";

describe("optionProblemText", () => {
  it("gives each problem its sentence", () => {
    expect(optionProblemText("duplicate_value")).toBe("Two choices save the same answer, so a client's pick can show as the other one.");
    expect(optionProblemText("min_selected_too_high")).toBe("The minimum number of choices is more than the choices there are, so nobody can finish this question.");
    expect(optionProblemText("required_on_single")).toBe("A choice is set to stay ticked, but only a multiple choice question can keep one ticked, so it is ignored.");
  });

  it("never shows a code name with an underscore", () => {
    const problems: OptionProblem[] = ["duplicate_value", "min_selected_too_high", "required_on_single", "other_text_on_mapped"];
    for (const problem of problems) expect(optionProblemText(problem)).not.toContain("_");
  });
});
