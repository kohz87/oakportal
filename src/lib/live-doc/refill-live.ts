import { fixedLiveParts } from "./fixed-live-parts";
import { followResolutions } from "./follow-resolutions";
import { isPageOnlyValue } from "./is-page-only-value";
import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { copyOwner } from "./people/copy-owner";
import { repeatedSections } from "./people/repeated-sections";
import { setListedPeople } from "./people/set-listed-people";
import { sameJson } from "./same-json";
import { toggleSection } from "./toggle-section";

// The document made from the answers as they are now (fresh), with the words somebody wrote in it before (mine): the text, also of the sections that are
// off, is mine; its people, sections and values are fresh, and so is which resolutions it has. What was typed over a listed person or over a value no batch may change stays too.
// Null when the two were not made from the same text: the template or its people's rows changed meanwhile, and the page says so.
export function refillLive(fresh: LiveDocument, mine: LiveDocument): LiveDocument | null {
  let live = mine;
  const by = { at: new Date(0).toISOString(), byId: null };
  for (const [list, people] of Object.entries(fresh.state.people)) if (repeatedSections(live.state, list).length > 0) live = setListedPeople(live, list, people, by);
  // The lists first: a resolution that is new comes with a copy for each of these people.
  live = followResolutions(live, fresh);
  const chosen = fresh.state.sectionOrder.filter((id) => copyOwner(fresh.state, id) === null).map((id) => ({ id, now: fresh.state.sections[id]! }));
  // Those that come on first, so that switching off never meets a text with only one section left when another is coming.
  for (const { id, now } of chosen.sort((a, b) => Number(b.now.on) - Number(a.now.on))) if (now.by !== "required") live = toggleSection(live, id, now.on, now.by);

  const person = (one: LivePerson, known: LivePerson | undefined): LivePerson => {
    if (!known) return one;
    if (known.other) return known;
    // An answer about each person ("item.shares") is the batch's; any other detail that was typed is this document's.
    return { ...one, fields: Object.fromEntries(Object.entries(one.fields).map(([key, field]) => [key, !key.startsWith("item.") && known.fields[key]?.source === "person" ? known.fields[key] : field])) };
  };
  const fields = Object.entries(fresh.state.fields).map(([key, field]) => {
    const known = Object.hasOwn(live.state.fields, key) ? live.state.fields[key]! : field;
    // Spaces at the end are still being typed.
    return [key, isPageOnlyValue(key, known) ? known : known.value !== field.value && known.value.trim() === field.value ? { ...field, value: known.value } : field] as const;
  });
  const { removedPeople } = live.state;
  const state = {
    ...live.state,
    fieldOrder: fresh.state.fieldOrder,
    fields: Object.fromEntries(fields),
    people: Object.fromEntries(Object.entries(fresh.state.people).map(([list, people]) => [list, people.map((one) => person(one, live.state.people[list]?.find((known) => known.key === one.key)))])),
    removedPeople,
  };
  const next = { doc: live.doc, state };
  return sameJson(fixedLiveParts({ ...next, state: { ...state, removedPeople: {} } }), fixedLiveParts({ ...fresh, state: { ...fresh.state, removedPeople: {} } })) ? next : null;
}
