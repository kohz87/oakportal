import { AGREEMENT_SLOT_TAGS } from "@/lib/templates/oak-doc/agreement-prototype-tags";

// True for a Word control that is not a field: a condition, a repeating section, a partial, a signature marker or no tag at all.
// The resolutions and agreement slots have a converter of their own.
export function isStructureTag(tag: string): boolean {
  return tag === "" || tag.startsWith("oakdoc.") || tag.startsWith("repeat.");
}

export const AGREEMENT_SLOTS: ReadonlyMap<string, string> = new Map(Object.values(AGREEMENT_SLOT_TAGS).flatMap(([name, old]) => [[name, name], [old, name]] as [string, string][]));
