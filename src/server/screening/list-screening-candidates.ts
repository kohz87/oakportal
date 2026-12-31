import type { Ctx } from "@/lib/ctx/types";
import { loadScreeningSubjects } from "./load-screening-subjects";
import { MOST_NAMES, type ScreeningTarget } from "./screening-run-schemas";
import { searchedByText } from "./searched-by-text";
import type { ScreeningCandidate } from "./subject-types";

// Whom the "Run check" dialog offers, with what each search uses. The first ten are chosen, but nobody who was searched in the last few minutes: that would cost a credit again.
export async function listScreeningCandidates(ctx: Ctx, target: ScreeningTarget): Promise<ScreeningCandidate[]> {
  let chosen = 0;
  return (await loadScreeningSubjects(ctx, target)).map((one) => {
    const isChosen = !one.blocked && !one.isRecent && chosen < MOST_NAMES;
    if (isChosen) chosen += 1;
    const about = [one.posts ? one.posts + "." : "", one.blocked ?? searchedByText(one), one.isRecent ? "Checked a few minutes ago." : ""];
    return { key: one.key, name: one.name, about: about.filter(Boolean).join(" "), blocked: one.blocked, isChosen };
  });
}
