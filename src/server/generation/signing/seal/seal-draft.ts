import { isRecord } from "@/lib/db/is-record";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { hideContactValues } from "@/lib/live-doc/hide-contact-values";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { documentSealSchema } from "@/lib/seal/document-seal-schema";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { readPrintMarks } from "../../read-print-marks";
import type { BatchDocument } from "../load-batch-company";
import { sealAbout } from "./seal-about";
import { sealLiveText } from "./seal-live-text";
import { sealPart } from "./seal-part";

// The seal of a made document as it stands in the database, beside the seal its page made of the same text before (readSetupSigners). What this person may not see is hidden here as it
// was on their page, so that the server alone says which parts have no mark. Neither such a part nor the filling of a Word file says what was written since: from the next revision
// on, a document with either has one more part.
export function sealDraft(one: BatchDocument, mayReadContacts: boolean): DocumentSeal {
  const printed = readPrintMarks(one);
  const about = sealAbout({ title: one.title, version: one.templateVersion, letterhead: isOakDocTemplate(one.contentJson) ? undefined : (printed?.letterhead ?? null) });
  const since = (label: string) => (one.revision === one.madeRevision ? {} : sealPart("changed", label, one.revision));
  if (one.liveState !== null) {
    const whole = checkLiveJson({ contentJson: one.contentJson, liveState: one.liveState });
    const text = sealLiveText(mayReadContacts ? whole : hideContactValues(whole, one.picked, []), { typedIds: one.typedIds, ids: printed?.ids ?? {}, hides: !mayReadContacts });
    return { ...about, ...text, ...(Object.values(text).some(({ mark }) => mark === null) ? since("a contact detail you can't see") : {}) };
  }
  const filled = documentSealSchema.safeParse(isRecord(one.diagnostics) ? one.diagnostics.seal : null).data;
  return { ...about, ...(filled ?? sealPart("words", "the wording", one.content)), ...since("the text") };
}
