// The plain sentence the builder and the preview show for each choice problem. Written for staff, not for code.
import type { OptionProblem } from "@/server/forms/list-field-option-problems";

const TEXT: Record<OptionProblem, string> = {
  duplicate_value: "Two choices save the same answer, so a client's pick can show as the other one.",
  min_selected_too_high: "The minimum number of choices is more than the choices there are, so nobody can finish this question.",
  required_on_single: "A choice is set to stay ticked, but only a multiple choice question can keep one ticked, so it is ignored.",
  other_text_on_mapped: "This question fills in a client record, which only takes the choice itself. Text typed in an Other box or a nested pick is kept in the response only.",
  extras_on_dropdown: "A dropdown cannot show an Other box, nested choices or a show rule on a choice, so they are ignored. Use a single choice question to offer them.",
};

export function optionProblemText(problem: OptionProblem): string {
  return TEXT[problem];
}
