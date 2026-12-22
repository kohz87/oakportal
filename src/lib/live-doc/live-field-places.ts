import { listFieldAttrs } from "./list-field-attrs";
import { listLiveFields } from "./list-live-fields";
import type { LiveDocument } from "./live-document";

// Where a live document uses its questions. text: how many places of the text show each one. elsewhere: the keys that stand in a section that
// is off, or in a repeated section, which prints only through its copies: those are no questions there.
export function liveFieldPlaces(live: LiveDocument): { text: Map<string, number>; elsewhere: Set<string> } {
  const text = new Map<string, number>();
  for (const { key, person } of listLiveFields(live)) if (!person) text.set(key, (text.get(key) ?? 0) + 1);
  const aside = Object.values(live.state.sections).flatMap((section) => [section.parked, section.pattern].filter((node) => node !== null));
  return { text, elsewhere: new Set(listFieldAttrs(aside).flatMap(({ key, person }) => (person ? [] : [key]))) };
}
