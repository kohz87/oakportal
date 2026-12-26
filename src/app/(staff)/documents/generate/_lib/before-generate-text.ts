import { countNoun } from "@/lib/labels/count-noun";

// The line beside Generate: what somebody should know of the documents before they are made: the orange fields still to fill in, the resolutions that say nothing, the headings with no resolution under them, the
// lists with nobody in them, and the documents nobody looked at. With nothing of that they are complete.
export function beforeGenerateText({ documents, blanks, wordless = 0, headless = 0, nobody = 0, unopened }: { documents: number; blanks: number; wordless?: number; headless?: number; nobody?: number; unopened: number }): string {
  const open = [
    ...(blanks > 0 ? [countNoun(blanks, "orange field") + " still to fill in"] : []),
    ...(wordless > 0 ? [countNoun(wordless, "resolution") + " without words"] : []),
    ...(headless > 0 ? [countNoun(headless, "document") + " with no resolution on"] : []),
    ...(nobody > 0 ? [countNoun(nobody, "list") + " with nobody in " + (nobody === 1 ? "it" : "them")] : []),
    ...(unopened > 0 ? [countNoun(unopened, "document") + " not opened yet"] : []),
  ];
  if (open.length > 0) return open.join(", ") + ".";
  return documents === 1 ? "The document is complete." : documents === 2 ? "Both documents are complete." : "All " + documents + " documents are complete.";
}
