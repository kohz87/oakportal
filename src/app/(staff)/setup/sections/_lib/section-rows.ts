import type { SectionKind } from "@/lib/templates/library/section-kinds";
import type { SectionUse } from "@/lib/templates/sections/oak-node-schemas";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import type { SectionUsers } from "@/server/templates/library/list-section-users";

export type SectionRow = { id: string; label: string; kind: SectionKind; use: SectionUse; users: SectionUsers | null; isWord: boolean };

// The rows of the Sections list: each section with its kind, how it starts and where it is used (null: nowhere). word: the ones that are still a Word file.
export function sectionRows(sections: readonly LibrarySection[], users: ReadonlyMap<string, SectionUsers>, word: ReadonlySet<string>): SectionRow[] {
  return sections.map(({ id, label, kind, settings }) => ({ id, label, kind, use: settings.use, users: users.get(id) ?? null, isWord: word.has(id) }));
}
