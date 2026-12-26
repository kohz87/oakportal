import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import type { DocumentSections } from "@/lib/templates/sections/document-sections-schema";
import type { OwnAnswers } from "@/server/generation/setup/own-answers-schema";
import { masterPayload } from "./master-payload";
import type { WizardState } from "./wizard-types";

// The company and the templates, at the versions the page shows them.
export type SetupRef = { templateIds: string[]; templateVersions: Record<string, number>; companyId: string };

// The one document a person or a fee is picked in, with its resolutions and the sections added to it, which ask and list people too.
export type SetupDocumentRef = Pick<SetupRef, "templateVersions" | "companyId"> & { templateId: string; resolutions?: ResolutionList; sections?: DocumentSections };

// All that the documents of one company are made from.
export type SetupInput = SetupRef & Pick<WizardState, "masterValues" | "companyAnswers" | "personAnswers" | "people"> & { open: string[]; own: OwnAnswers; sections: WizardState["sectionTicks"] };

// What the server needs to make the documents of one company from the answers as they are. keys: the shared questions the chosen templates ask. Its text (JSON) also tells
// whether documents made before are still what the answers give.
export function setupInput(state: WizardState, companyId: string, keys: readonly string[]): SetupInput {
  // An answer that was taken back leaves an empty entry, which says no more than none.
  const only = <T extends object>(all: Readonly<Record<string, T>>): Record<string, T> => (Object.hasOwn(all, companyId) && Object.keys(all[companyId]!).length > 0 ? { [companyId]: all[companyId]! } : {});
  const { templateIds, versions, masterValues, companyAnswers, personAnswers, people, own, sectionTicks } = state;
  return {
    templateIds,
    templateVersions: Object.fromEntries(Object.entries(versions).filter(([id]) => templateIds.includes(id))),
    companyId,
    open: templateIds,
    masterValues: masterPayload(keys, masterValues),
    companyAnswers: only(companyAnswers),
    personAnswers: only(personAnswers),
    people: only(people),
    own: only(own),
    sections: { batch: sectionTicks.batch, companies: only(sectionTicks.companies) },
  };
}
