import { useMemo } from "react";
import type { DeskReader } from "../../_live/_lib/desk-types";
import { pickSetupAnswerAction } from "../actions/pick-setup-answer-action";
import { pickSetupPeopleAction } from "../actions/pick-setup-people-action";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import type { SetupDocuments } from "./use-setup-documents";
import type { WizardState } from "./wizard-types";

// How the page of a document that is not made yet asks the server about one person or fee. A pick is remembered with the values it gave, so that Undo goes back to
// the person and not only to their name.
export function useSetupReader({ companyId, templateId }: DocumentAt, latest: () => WizardState, picked: SetupDocuments["picked"]): DeskReader {
  return useMemo(() => {
    const ref = () => {
      const { own, versions } = latest();
      const { resolutions, sections } = ownAnswers(own, { companyId, templateId });
      return { companyId, templateId, templateVersions: versions, ...(resolutions ? { resolutions } : {}), ...(sections ? { sections } : {}) };
    };
    return {
      answer: async (key, answer) => {
        const result = await pickSetupAnswerAction({ ...ref(), key, answer });
        if (result.ok) picked(companyId, { key, answer, values: Object.fromEntries(Object.entries(result.values).map(([one, { value }]) => [one, value])) });
        return result;
      },
      person: (list, person) => pickSetupPeopleAction({ ...ref(), list, person }),
    };
  }, [companyId, templateId, latest, picked]);
}
