import type { RepeatRow } from "@/lib/templates/repeats/repeat-row";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import type { SignPlace } from "./sign-mark";

// Where a signature block stands: its section ("-" outside one), its person ("-" without one; listed is who an {{#each}} wrote it for, when they were replaced) and which block of theirs it is.
// A resolution is not a person, so a block in one is for nobody in particular.
export function signPlace(section: Pick<SectionAttrs, "id" | "repeat"> | null, row: RepeatRow | null, block: string, listed: string | null = null): SignPlace {
  const name = section?.repeat && section.repeat !== "resolutions" ? row?.values[REPEAT_ITEM_NAMES[section.repeat][0] + ".name"] : undefined;
  return {
    key: [section?.id ?? "-", row?.key ?? listed ?? "-", block].join("|"),
    person: row && name !== undefined ? { key: row.key, name: name.trim() } : null,
  };
}
