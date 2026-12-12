// The plain sentence the builder and the preview show for each choice problem. Written for staff, not for code.
import type { OptionProblem } from "@/server/forms/list-field-option-problems";

const TEXT: Record<OptionProblem, string> = {
  duplicate_value: "Two choices save the same answer, so a client's pick can show as the other one.",
  text_box_not_shown: "A choice that should open a text box has none, so the client has nowhere to type.",
  nested_choices: "Some choices sit under other choices and are not shown to the client.",
  choice_rule: "A choice has its own show or hide rule, which is ignored, so it shows to everyone.",
};

export function optionProblemText(problem: OptionProblem): string {
  return TEXT[problem];
}
