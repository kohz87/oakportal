import { isRecord } from "@/lib/db/is-record";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { documentSealSchema } from "@/lib/seal/document-seal-schema";
import type { BatchDocument } from "../load-batch-company";
import { sealAbout } from "./seal-about";
import { sealLiveText } from "./seal-live-text";
import { sealPart } from "./seal-part";

// The seal of a made document as it stands in the database, beside the seal its page made of the same text before (readSetupSigners). A Word file has the one of its filling, which
// says nothing of what was written in it since: from the next revision on it has one more part.
export function sealDraft(one: BatchDocument): DocumentSeal {
  const about = sealAbout({ title: one.title, version: one.templateVersion, useLetterhead: one.useLetterhead });
  if (one.liveState !== null) return { ...about, ...sealLiveText(checkLiveJson({ contentJson: one.contentJson, liveState: one.liveState }), one.typedIds) };
  const filled = documentSealSchema.safeParse(isRecord(one.diagnostics) ? one.diagnostics.seal : null).data;
  return { ...about, ...(filled ?? sealPart("words", "the wording", one.content)), ...(one.revision === one.madeRevision ? {} : sealPart("changed", "the text", one.revision)) };
}
