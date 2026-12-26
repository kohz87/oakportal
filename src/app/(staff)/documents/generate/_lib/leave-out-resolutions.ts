import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { OwnAnswers } from "@/server/generation/setup/own-answers-schema";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";
import { setResolutions } from "./set-resolutions";

// The answers of the batch with no resolutions given for one document: no list of its own, and the text shared by the batch is not for it.
export function leaveOutResolutions(own: OwnAnswers, at: DocumentAt): OwnAnswers {
  const without = setResolutions(own, at, undefined);
  const mine = ownAnswers(without, at);
  return setOwnDocument(without, at, { ...mine, masterValues: { ...mine.masterValues, [RESOLUTIONS_TEXT_KEY]: "" } });
}
