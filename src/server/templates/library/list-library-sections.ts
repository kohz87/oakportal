import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { firstWords } from "@/lib/templates/library/first-words";
import { kindOfCategory } from "@/lib/templates/library/kind-of-category";
import type { LibrarySectionSource } from "@/lib/templates/library/library-section-node";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import type { SectionKind } from "@/lib/templates/library/section-kinds";

export type LibrarySection = LibrarySectionSource & { id: string; about: string; kind: SectionKind; version: number; first: string };

// The live sections of the library by name, with their kind, how their wording begins (first), and what a template starts with. Give one to librarySectionNode to put it
// in a template.
export async function listLibrarySections(ctx: Ctx): Promise<LibrarySection[]> {
  await requirePermission(ctx, "partials", "read");
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { deletedAt: null }, select: { id: true, name: true, displayName: true, header: true, description: true, category: true, settings: true, version: true, contentJson: true } });
  return rows
    .map(({ id, name, displayName, header, description, category, settings, version, contentJson }) => ({
      id,
      name,
      label: displayName?.trim() || name,
      heading: header?.trim() || null,
      about: description?.trim() ?? "",
      kind: kindOfCategory(category),
      settings: readSectionSettings(settings, category),
      version,
      first: isTiptapNode(contentJson) ? firstWords(contentJson, header?.trim() || displayName?.trim() || name) : "",
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
