import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { notAddableText } from "@/lib/templates/library/not-addable-text";
import { sectionAddStop } from "@/lib/templates/library/section-add-stop";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "../load-partial-map";
import { findScopeSectionIds } from "../word-section/find-scope-section-ids";

// The published wording of sections of the library that are about to go into a template, with the sections inside them, by reference name. Refuses one that is gone, and one that can't go in as it is
// (section-add-stop.ts), such as a Word file, which would print nothing.
export async function loadSectionWordings(ctx: Ctx, names: readonly string[]): Promise<Record<string, TiptapNode>> {
  await requirePermission(ctx, "templates", "update");
  await requirePermission(ctx, "partials", "read");
  const wanted = [...new Set(names)].slice(0, 200);
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { deletedAt: null, name: { in: wanted } }, select: { id: true, name: true, displayName: true, category: true, content: true, contentJson: true } });
  if (rows.length < wanted.length) throw new ValidationError("A section is not in the library any more. Open this again to see what is.");
  const scopes = await findScopeSectionIds(ctx, rows.map((row) => row.id));
  const problem = notAddableText(rows.map((row) => ({ label: row.displayName?.trim() || row.name, stop: sectionAddStop({ ...row, isUsed: scopes.has(row.id) }) ?? undefined })));
  if (problem) throw new ValidationError(problem);
  return Object.fromEntries(await loadPartialMap(ctx, wanted));
}
