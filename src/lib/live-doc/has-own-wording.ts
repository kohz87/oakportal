import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import type { LiveDocument } from "./live-document";
import { isPageOnlyValue } from "./is-page-only-value";
import { makePersonCopy } from "./people/make-person-copy";
import { copyOwner } from "./people/copy-owner";
import { repeatedSections } from "./people/repeated-sections";
import { refillLive } from "./refill-live";
import { sameJson } from "./same-json";

// Whether somebody changed more in a document than its answers: words, looks, a detail of a listed person, or a value no batch may change. made is the
// document as it comes from answers alone, whichever they were. Such a document is kept, and asked about before it is dropped.
export function hasOwnWording(made: LiveDocument, mine: LiveDocument): boolean {
  const { state } = mine;
  const own = Object.values(state.people).flat().concat(Object.values(state.removedPeople).flat());
  if (own.some((one) => one.other || Object.entries(one.fields).some(([key, field]) => field.source === "person" && !key.startsWith("item.")))) return true;
  if (Object.entries(state.fields).some(([key, field]) => isPageOnlyValue(key, field))) return true;
  // A section that was added since: only the next reading can tell its own words from the library's.
  if (state.sectionOrder.some((id) => isAddedSection(id) && !Object.hasOwn(made.state.sections, id))) return true;
  const same = refillLive(made, mine);
  if (!same || !sameJson(same.doc, made.doc)) return true;
  if (Object.entries(same.state.sections).some(([id, { parked }]) => !copyOwner(same.state, id) && !same.state.sections[id]!.pattern && !sameJson(parked, made.state.sections[id]?.parked ?? null))) return true;
  // Each person's copy that is set aside, theirs or their section's, against a new one.
  const copies = [
    ...Object.entries(same.state.sections).flatMap(([id, { parked }]) => {
      const owner = parked && copyOwner(same.state, id);
      return owner ? [{ copy: parked, pattern: owner.pattern, person: owner.person }] : [];
    }),
    ...Object.entries(same.state.removedPeople).flatMap(([list, people]) => people.flatMap(({ parked, ...person }) => Object.values(parked).flatMap((copy) => {
      const pattern = repeatedSections(same.state, list).find((one) => makePersonCopy(one, person)?.attrs.id === copy.attrs.id);
      return pattern ? [{ copy, pattern, person }] : [];
    }))),
  ];
  return copies.some(({ copy, pattern, person }) => !sameJson(copy, makePersonCopy(pattern, person)));
}
