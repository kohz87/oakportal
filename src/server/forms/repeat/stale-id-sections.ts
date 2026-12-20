import { idStamp } from "./id-stamp";
import { readRepeatSections } from "./read-repeat-sections";
import type { RepeatSection, SectionField } from "./repeat-types";

// The sections whose page was drawn from a different draft than the one stored now: the stamp the page posted is not the stamp of
// the stored answers. A section the post carries no stamp for (a hand-made post) is not checked.
export function staleIdSections<F extends SectionField>(fields: readonly F[], stored: Record<string, unknown>, stamps: Record<string, string> | undefined): RepeatSection<F>[] {
  if (!stamps) return [];
  return readRepeatSections(fields).filter((section) => stamps[section.start.key] !== undefined && stamps[section.start.key] !== idStamp(section, stored));
}
