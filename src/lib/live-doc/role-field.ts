import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveState } from "./live-state-schema";
import { copyOwner } from "./people/copy-owner";
import { entryField } from "./people/entry-field";

// The field a {{key}} in a signature block stands for, by the section the block is in: in one person's copy {{director.role}} is theirs.
export function roleField(state: LiveState, sectionId: string | null, key: string): FieldAttrs {
  const owner = sectionId === null ? null : copyOwner(state, sectionId);
  return (owner && entryField(key, owner.pattern.attrs.repeat!, { list: owner.list, key: owner.person.key })) ?? { key, person: null };
}
