import type { Ctx } from "@/lib/ctx/types";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findScopeSectionIds } from "./find-scope-section-ids";
import { readWordSection, type WordSection } from "./read-word-section";

// What Convert would make of a section, or why it can't; null for one that is in Oakportal's format already.
export async function readWordSectionState(ctx: Ctx, section: { id: string; contentJson: unknown; placeholders: unknown }): Promise<WordSection | { problem: string; tryAgain?: true } | null> {
  await requirePermission(ctx, "partials", "read");
  if (!isOakDocTemplate(section.contentJson)) return null;
  return readWordSection(section, (await findScopeSectionIds(ctx, [section.id])).size > 0);
}
