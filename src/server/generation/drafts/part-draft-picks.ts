import type { Ctx } from "@/lib/ctx/types";
import { loadOldPicks } from "../people/load-old-picks";
import type { WizardDraftState } from "./schemas";

// A draft kept before each record had a key of its own opens with the people it had (partOldPicks): those of the batch, and those one document chose for itself, in the order they stood.
export async function partDraftPicks(ctx: Ctx, state: WizardDraftState): Promise<WizardDraftState> {
  if (state.peopleBy === "record") return state;
  const next: WizardDraftState = { ...state, peopleBy: "record", people: { ...state.people }, personAnswers: { ...state.personAnswers }, own: { ...state.own } };
  for (const [companyId, people] of Object.entries(state.people)) {
    const now = await loadOldPicks(ctx, companyId, { people, personAnswers: state.personAnswers[companyId] ?? {} });
    next.people[companyId] = now.people;
    if (Object.keys(now.personAnswers).length > 0) next.personAnswers[companyId] = now.personAnswers;
  }
  for (const [companyId, documents] of Object.entries(state.own)) {
    next.own[companyId] = { ...documents };
    for (const [templateId, own] of Object.entries(documents)) {
      if (!own.people) continue;
      const now = await loadOldPicks(ctx, companyId, { people: own.people, personAnswers: own.personAnswers ?? {} });
      const order = own.peopleOrder ? (await loadOldPicks(ctx, companyId, { people: own.peopleOrder, personAnswers: {} })).people : undefined;
      next.own[companyId]![templateId] = { ...own, people: now.people, ...(Object.keys(now.personAnswers).length > 0 ? { personAnswers: now.personAnswers } : {}), ...(order ? { peopleOrder: order } : {}) };
    }
  }
  return next;
}
