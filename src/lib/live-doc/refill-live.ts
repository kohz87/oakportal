import { fixedLiveParts } from "./fixed-live-parts";
import { followSections } from "./follow-sections";
import { followParts } from "./sections/follow-parts";
import { isPageOnlyValue } from "./is-page-only-value";
import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { copyOwner } from "./people/copy-owner";
import { followPersonKeys } from "./people/follow-person-keys";
import { repeatedSections } from "./people/repeated-sections";
import { setListedPeople } from "./people/set-listed-people";
import { sameJson } from "./same-json";
import { toggleSection } from "./toggle-section";
import { writeOutGoneFields, type GoneField } from "./write-out-gone-fields";

// The document made from the answers as they are now (fresh), with the words somebody wrote in it before (written): the text, also of the sections that are
// off, is as written; its people, sections, their order and its values are fresh. What was typed over a listed person or over a value no batch may change stays too.
// Null when the two were not made from the same text: the template or its people's rows changed meanwhile, and the page says so. onGone: told of each question whose place in these words is not asked any more.
export function refillLive(fresh: LiveDocument, written: LiveDocument, onGone?: (gone: GoneField) => void): LiveDocument | null {
  const mine = followPersonKeys(written, fresh);
  let live = followParts(mine, fresh);
  const by = { at: new Date(0).toISOString(), byId: null };
  for (const [list, people] of Object.entries(fresh.state.people)) if (repeatedSections(live.state, list).length > 0) live = setListedPeople(live, list, people, by);
  // The lists first: a section that is new comes with a copy for each of these people.
  live = followSections(live, fresh);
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
  // Wording kept from before documents knew where their resolutions go does not say it.
  const { resolutionsUnder: _was, itemFields: _asked, ...rest } = live.state;
  void [_was, _asked];
  const state = {
    ...rest,
    ...(fresh.state.resolutionsUnder === undefined ? {} : { resolutionsUnder: fresh.state.resolutionsUnder }),
    ...(fresh.state.itemFields ? { itemFields: fresh.state.itemFields } : {}),
    fieldOrder: fresh.state.fieldOrder,
    fields: Object.fromEntries(fields),
    people: Object.fromEntries(Object.entries(fresh.state.people).map(([list, people]) => [list, people.map((one) => person(one, live.state.people[list]?.find((known) => known.key === one.key)))])),
    removedPeople,
  };
  // Its sections may ask other questions now than when somebody wrote in them.
  const next = writeOutGoneFields({ doc: live.doc, state }, mine.state, onGone);
  return sameJson(fixedLiveParts({ ...next, state: { ...next.state, removedPeople: {} } }), fixedLiveParts({ ...fresh, state: { ...fresh.state, removedPeople: {} } })) ? next : null;
}
