import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import type { LiveState } from "../live-state-schema";
import { listRepeat } from "./list-repeat";
import { peopleListLabel } from "./people-list-label";
import { repeatedSections } from "./repeated-sections";

// The names of the lists of people a section that is on prints, with nobody in them.
export function emptyPeopleLists(state: LiveState): string[] {
  return Object.keys(state.people).flatMap((list) => {
    const repeat = listRepeat(list);
    if (!repeat || repeat === "resolutions" || isAgreementRepeat(repeat) || state.people[list]!.length > 0) return [];
    const printed = repeatedSections(state, list).find(({ attrs }) => state.sections[attrs.id]!.on);
    return printed ? [peopleListLabel(printed.attrs)] : [];
  });
}
