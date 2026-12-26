// What a control tag needs that Oakportal cannot fill yet, in plain words, or null when it can be filled. (An engagement letter's slots
// are filled from its agreement, and per-person fields from the answers given when generating, so neither is listed here.)
export function unsupportedLabel(tag: string): string | null {
  return tag.startsWith("oakdoc.partial:") ? "other Word sections" : null;
}
