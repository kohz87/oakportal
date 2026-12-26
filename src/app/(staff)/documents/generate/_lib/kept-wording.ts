import { hasOwnWording } from "@/lib/live-doc/has-own-wording";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sameJson } from "@/lib/live-doc/same-json";
import { sameWording } from "./same-wording";
import type { OpenedCompany } from "./setup-types";
import { ownAnswers } from "./own-answers";
import { withAside } from "./with-aside";
import type { WizardState } from "./wizard-types";
import { wordingOnly } from "./wording-only";

// The batch with the wording of every opened document as it is now (wordingOnly), also of its sections that cannot be put in now. A document that was not opened keeps the wording it came with. The same
// batch when nothing changed.
export function keptWording(state: WizardState, companies: Readonly<Record<string, OpenedCompany>>): WizardState {
  const wording: Record<string, Record<string, LiveDocument>> = {};
  for (const companyId of state.companyIds) {
    const documents = companies[companyId]?.documents ?? [];
    for (const templateId of state.templateIds) {
      const one = documents.find((each) => each.templateId === templateId);
      const order = ownAnswers(state.own, { companyId, templateId }).sections?.order ?? [];
      const known = state.wording[companyId]?.[templateId];
      const read = one ? (!one.word && (one.lost || one.aside.length > 0 || hasOwnWording(one.made, one.live)) ? wordingOnly(withAside(one, order)) : undefined) : known;
      const mine = read && known && sameWording(read, known) ? known : read;
      if (mine) wording[companyId] = { ...wording[companyId], [templateId]: mine };
    }
  }
  return sameJson(wording, state.wording) ? state : { ...state, wording };
}
