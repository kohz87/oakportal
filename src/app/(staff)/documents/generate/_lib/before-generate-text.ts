import { countNoun } from "@/lib/labels/count-noun";

// The line beside Generate: how many documents it makes, and what somebody should know of them before: the orange fields still blank, the resolutions that say nothing, the lists with nobody in them, and the documents nobody looked at.
export function beforeGenerateText({ documents, blanks, wordless = 0, nobody = 0, unopened }: { documents: number; blanks: number; wordless?: number; nobody?: number; unopened: number }): string {
  return [
    countNoun(documents, "document"),
    ...(blanks > 0 ? [countNoun(blanks, "orange field") + " still blank"] : []),
    ...(wordless > 0 ? [countNoun(wordless, "resolution") + " without words"] : []),
    ...(nobody > 0 ? [countNoun(nobody, "list") + " with nobody in " + (nobody === 1 ? "it" : "them")] : []),
    ...(unopened > 0 ? [unopened + " not opened yet"] : []),
  ].join(", ") + ".";
}
