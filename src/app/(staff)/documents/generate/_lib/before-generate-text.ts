import { countNoun } from "@/lib/labels/count-noun";

// The line beside Generate: how many documents it makes, and what somebody should know of them before: the orange fields still blank, and the documents nobody looked at.
export function beforeGenerateText({ documents, blanks, unopened }: { documents: number; blanks: number; unopened: number }): string {
  return [
    countNoun(documents, "document"),
    ...(blanks > 0 ? [countNoun(blanks, "orange field") + " still blank"] : []),
    ...(unopened > 0 ? [unopened + " not opened yet"] : []),
  ].join(", ") + ".";
}
