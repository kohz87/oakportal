import { ConflictError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { findBlanks } from "@/lib/live-doc/find-blanks";

// A document goes for signing only when every field in its text is filled in, whatever the page said. One without live fields (a Word file) is checked when it is finalised.
export function assertNothingBlank(documents: readonly { title: string; contentJson: unknown; liveState: unknown }[]): void {
  for (const { title, contentJson, liveState } of documents) {
    if (liveState === null) continue;
    const blanks = findBlanks(checkLiveJson({ contentJson, liveState })).length;
    if (blanks > 0) throw new ConflictError(title + " still has " + countNoun(blanks, "blank") + ". Fill it in first.");
  }
}
