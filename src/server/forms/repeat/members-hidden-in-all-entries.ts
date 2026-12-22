import { entryFieldKey } from "./entry-field-key";

// The keys of the section questions that no entry shows: every entry's copy ("key#n") is hidden, or there is no entry at all.
// hiddenEntryKeys holds the hidden "key#n" names. A notice inside a section is on the page once per person, so it counts as showing
// as soon as one person's copy shows.
export function membersHiddenInAllEntries(members: readonly { key: string }[], hiddenEntryKeys: ReadonlySet<string>, entries: number): Set<string> {
  const none = new Set<string>();
  for (const member of members) {
    let shown = false;
    for (let entry = 0; entry < entries && !shown; entry += 1) shown = !hiddenEntryKeys.has(entryFieldKey(member.key, entry));
    if (!shown) none.add(member.key);
  }
  return none;
}
