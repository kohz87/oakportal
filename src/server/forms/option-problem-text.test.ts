// Every choice problem has one plain sentence, with no code names or underscores showing to staff.
import { describe, expect, it } from "vitest";
import type { OptionProblem } from "@/server/forms/list-field-option-problems";
import { optionProblemText } from "@/server/forms/option-problem-text";

describe("optionProblemText", () => {
  it("gives each problem its sentence", () => {
    expect(optionProblemText("duplicate_value")).toBe("Two choices save the same answer, so a client's pick can show as the other one.");
    expect(optionProblemText("text_box_not_shown")).toBe("A choice that should open a text box has none, so the client has nowhere to type.");
    expect(optionProblemText("nested_choices")).toBe("Some choices sit under other choices and are not shown to the client.");
    expect(optionProblemText("choice_rule")).toBe("A choice has its own show or hide rule, which is ignored, so it shows to everyone.");
  });

  it("never shows a code name with an underscore", () => {
    const problems: OptionProblem[] = ["duplicate_value", "text_box_not_shown", "nested_choices", "choice_rule"];
    for (const problem of problems) expect(optionProblemText(problem)).not.toContain("_");
  });
});
