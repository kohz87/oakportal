import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import type { OwnAnswers } from "@/server/generation/setup/own-answers-schema";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";

// The answers of the batch with another list of resolutions for one document. Without a list it has its template's again.
export function setResolutions(own: OwnAnswers, at: DocumentAt, list: ResolutionList | undefined): OwnAnswers {
  const { resolutions: _before, ...rest } = ownAnswers(own, at);
  void _before;
  return setOwnDocument(own, at, list ? { ...rest, resolutions: list } : rest);
}
