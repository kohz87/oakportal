import { ValidationError } from "@/lib/errors";
import { lostResolutions } from "@/lib/templates/resolutions/lost-resolutions";
import { noResolutionPlaceText } from "@/lib/templates/resolutions/no-resolution-place-text";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { BatchTemplate } from "../sections/load-batch-templates";
import type { OwnDocumentAnswers } from "../setup/own-answers-schema";
import type { TellProblem } from "../setup/tell-problem";
import type { DocumentTemplate } from "./document-template";

// Stops the documents of one company that were given resolutions their template has no place for, by name; with tell it is told. A template whose text asks for them as a field prints them there.
export function refuseLostResolutions(documents: readonly { template: BatchTemplate; made: DocumentTemplate; mine: OwnDocumentAnswers | undefined }[], shared: Readonly<Record<string, string>>, tell?: TellProblem): void {
  const given = documents.map(({ template, made, mine }) => ({
    templateId: template.id,
    category: template.category,
    sections: template.sections,
    takes: made.list !== null || template.uses.some((use) => use.key === RESOLUTIONS_TEXT_KEY),
    own: mine?.resolutions !== undefined,
    values: mine?.masterValues ?? {},
  }));
  for (const id of lostResolutions(given, shared)) {
    const message = noResolutionPlaceText(documents.find(({ template }) => template.id === id)!.template.name);
    if (!tell) throw new ValidationError(message);
    tell({ templateId: id, message, given: "resolutions" });
  }
}
