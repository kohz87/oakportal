import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import type { LiveState } from "../live-state-schema";
import { listRepeat } from "./list-repeat";
import { ownsAgreementList } from "./owns-agreement-list";
import { peopleListLabel } from "./people-list-label";
import { repeatedSections } from "./repeated-sections";

// The names of the lists of people a section that is on prints, with nobody in them.
export function emptyPeopleLists(state: LiveState): string[] {
  return Object.keys(state.people).flatMap((list) => {
    const repeat = listRepeat(list);
    if (!repeat || repeat === "resolutions" || state.people[list]!.length > 0) return [];
    // Nobody was taken out of an agreement's list here: it is as the agreement has it.
    if (isAgreementRepeat(repeat) && !ownsAgreementList(state, list)) return [];
    const printed = repeatedSections(state, list).find(({ attrs }) => state.sections[attrs.id]!.on);
    return printed ? [peopleListLabel(printed.attrs)] : [];
  });
}
