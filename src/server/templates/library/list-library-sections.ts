import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { kindOfCategory } from "@/lib/templates/library/kind-of-category";
import type { LibrarySectionSource } from "@/lib/templates/library/library-section-node";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import type { SectionKind } from "@/lib/templates/library/section-kinds";

export type LibrarySection = LibrarySectionSource & { id: string; about: string; kind: SectionKind; version: number };

// The live sections of the library by name, with their kind and what a template starts with. Not their wording, so it is light. Give one to librarySectionNode to put it
// in a template.
export async function listLibrarySections(ctx: Ctx): Promise<LibrarySection[]> {
  await requirePermission(ctx, "partials", "read");
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { deletedAt: null }, select: { id: true, name: true, displayName: true, header: true, description: true, category: true, settings: true, version: true } });
  return rows
    .map(({ id, name, displayName, header, description, category, settings, version }) => ({
      id,
      name,
      label: displayName?.trim() || name,
      heading: header?.trim() || null,
      about: description?.trim() ?? "",
      kind: kindOfCategory(category),
      settings: readSectionSettings(settings, category),
      version,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
