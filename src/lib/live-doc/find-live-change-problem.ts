import { fixedLiveParts } from "./fixed-live-parts";
import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { followPeople } from "./people/follow-people";
import { sameJson } from "./same-json";

// Why a changed document cannot have come from this one, or null. A section may only say it was decided for the batch if it was. People may be
// taken out and brought back, and added as the records have them (fresh, read by the server); a listed person's value may only name another
// source than somebody typing it if it had it.
export function findLiveChangeProblem(before: LiveDocument, after: LiveDocument, fresh: Readonly<Record<string, readonly LivePerson[]>> = {}): string | null {
  const expected = followPeople(before, after, fresh);
  const batch = after.state.sectionOrder.some((id) => {
    const now = after.state.sections[id]!;
    const old = expected.state.sections[id];
    return now.by === "batch" && !(old?.by === "batch" && old.on === now.on);
  });
  if (batch || !sameJson(fixedLiveParts(expected), fixedLiveParts(after))) return "This document's questions, sections or people were changed in a way that is not possible here. Reload the page and try again.";
  const everyone = (state: LiveDocument["state"], list: string): LivePerson[] => [...(state.people[list] ?? []), ...(state.removedPeople[list] ?? [])];
  const claimed = [...new Set([...Object.keys(after.state.people), ...Object.keys(after.state.removedPeople)])].some((list) =>
    everyone(after.state, list).some((one) => {
      const old = everyone(expected.state, list).find((other) => other.key === one.key)!;
      return Object.entries(one.fields).some(([key, field]) => field.source !== "person" && !sameJson(field, old.fields[key]));
    }),
  );
  return claimed ? "A person's details were changed in a way that is not possible here. Reload the page and try again." : null;
}
