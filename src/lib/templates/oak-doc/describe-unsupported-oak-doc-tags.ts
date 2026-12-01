import { unsupportedLabel } from "./unsupported-label";

// What a Word template contains that Oakportal cannot fill yet: reusable partials, agreement services, fees and entities, and
// per-person answers (item.<key> fields). Plain words, each once; empty when everything can be filled.
export function describeUnsupportedOakDocTags(tags: Iterable<string>): string[] {
  const found = new Set<string>();
  for (const tag of tags) {
    const label = unsupportedLabel(tag);
    if (label) found.add(label);
  }
  return [...found];
}
