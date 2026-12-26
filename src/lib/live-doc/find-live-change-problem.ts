import { fixedLiveParts } from "./fixed-live-parts";
import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { followPeople } from "./people/follow-people";
import { sameJson } from "./same-json";
import { arrangeLive } from "./sections/arrange-live";
import { baseSectionIds } from "./sections/base-section-ids";

// Why a changed document cannot have come from this one, or null. Its sections may be moved; one that is new must be in before already (sections/join-sent-sections.ts). A section may only say it was decided for the batch if it was. People may be
// taken out and brought back, and added as the records have them (fresh, read by the server); a listed person's value may only name another
// source than somebody typing it if it had it, and they may become somebody else (other) without the ID number they had.
export function findLiveChangeProblem(before: LiveDocument, after: LiveDocument, fresh: Readonly<Record<string, readonly LivePerson[]>> = {}): string | null {
  const expected = followPeople(before, after, fresh);
  const batch = after.state.sectionOrder.some((id) => {
    const now = after.state.sections[id]!;
    const old = expected.state.sections[id];
    return now.by === "batch" && !(old?.by === "batch" && old.on === now.on);
  });
  // Sections may stand in another order; each person's copies then stand as they are written out anew (sections/arrange-live.ts).
  const parts = fixedLiveParts(after);
  const isSame = [expected, arrangeLive(expected, baseSectionIds(after.state))].some((one) => sameJson(fixedLiveParts(one), parts));
  if (batch || !isSame) return "This document's questions, sections or people were changed in a way that is not possible here. Reload the page and try again.";
  const everyone = (state: LiveDocument["state"], list: string): LivePerson[] => [...(state.people[list] ?? []), ...(state.removedPeople[list] ?? [])];
  const claimed = [...new Set([...Object.keys(after.state.people), ...Object.keys(after.state.removedPeople)])].some((list) =>
    everyone(after.state, list).some((one) => {
      const old = everyone(expected.state, list).find((other) => other.key === one.key)!;
      // Whoever was replaced never becomes the person of the record again, and the ID number of the person before never stays.
      if (one.other !== old.other && (!one.other || Object.values(one.fields).some((field) => field.idKey && Object.values(old.fields).some((was) => was.idKey === field.idKey)))) return true;
      return Object.entries(one.fields).some(([key, field]) => field.source !== "person" && !sameJson(field, old.fields[key]));
    }),
  );
  return claimed ? "A person's details were changed in a way that is not possible here. Reload the page and try again." : null;
}
