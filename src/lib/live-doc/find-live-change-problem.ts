import { fixedLiveParts } from "./fixed-live-parts";
import type { LiveDocument } from "./live-document";
import { sameJson } from "./same-json";

// Why a changed document cannot have come from this one, or null. A section may only say it was decided for the batch if it was, and a
// listed person's value may only name another source if it already did.
export function findLiveChangeProblem(before: LiveDocument, after: LiveDocument): string | null {
  const from = fixedLiveParts(before);
  const to = fixedLiveParts(after);
  const batch = after.state.sectionOrder.some((id) => {
    const now = after.state.sections[id]!;
    const old = before.state.sections[id];
    return now.by === "batch" && !(old?.by === "batch" && old.on === now.on);
  });
  if (batch || !sameJson(from, to)) return "This document's questions or sections were changed in a way that is not possible here. Reload the page and try again.";
  const claimed = Object.entries(after.state.people).some(([list, people]) =>
    people.some((one, i) => Object.entries(one.fields).some(([key, field]) => field.source !== "person" && !sameJson(field, before.state.people[list]![i]!.fields[key]))),
  );
  return claimed ? "A person's details were changed in a way that is not possible here. Reload the page and try again." : null;
}
