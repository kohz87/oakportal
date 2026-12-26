import { countNoun } from "@/lib/labels/count-noun";
import { openPointsOf } from "../open-points-of";
import { EnvelopeStop } from "./envelope-stop";

// A document goes into an envelope only when it is complete, whatever the page said (open-points.ts). What a person may mean so, a list with nobody in it, was confirmed when the document was finalised by itself; a
// draft that has it is not finalised on the way. One without live fields (a Word file) is checked when it is finalised.
export function assertNothingBlank(documents: readonly { id: string; title: string; status: string; content: string; contentJson: unknown; liveState: unknown; metadata: unknown }[]): void {
  for (const doc of documents) {
    if (doc.liveState === null) continue;
    const { blanks, needs } = openPointsOf(doc, null);
    if (blanks > 0) throw new EnvelopeStop("blank", doc.title + " still has " + countNoun(blanks, "blank") + ". Fill it in first.", [doc.id]);
    if (doc.status === "DRAFT" && needs.length > 0) throw new EnvelopeStop("blank", doc.title + " is not complete. " + needs.join(" ") + " Open it to finish it. If it is meant so, finalise it there first.", [doc.id]);
  }
}
