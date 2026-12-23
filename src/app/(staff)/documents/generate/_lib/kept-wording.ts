import { hasOwnWording } from "@/lib/live-doc/has-own-wording";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sameJson } from "@/lib/live-doc/same-json";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";
import { wordingOnly } from "./wording-only";

// The batch with the wording of every opened document as it is now (wordingOnly). A document that was not opened keeps the wording it came with. The same
// batch when nothing changed.
export function keptWording(state: WizardState, companies: Readonly<Record<string, OpenedCompany>>): WizardState {
  const wording: Record<string, Record<string, LiveDocument>> = {};
  for (const companyId of state.companyIds) {
    const documents = companies[companyId]?.documents ?? [];
    for (const templateId of state.templateIds) {
      const one = documents.find((known) => known.templateId === templateId);
      const mine = one ? (one.lost ? state.wording[companyId]?.[templateId] : !one.word && hasOwnWording(one.made, one.live) ? wordingOnly(one.live) : undefined) : state.wording[companyId]?.[templateId];
      if (mine) wording[companyId] = { ...wording[companyId], [templateId]: mine };
    }
  }
  return sameJson(wording, state.wording) ? state : { ...state, wording };
}
