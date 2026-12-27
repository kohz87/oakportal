import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadReadablePartials } from "./load-readable-partials";

// The wording the library has now for the sections a template on screen follows, with those inside them, by reference name. One that is gone is left out, which is how the page learns it. Somebody who
// may not read the library gets no more than they may (load-readable-partials.ts).
export async function refreshSectionWordings(ctx: Ctx, templateId: string, names: readonly string[]): Promise<Record<string, TiptapNode>> {
  await requirePermission(ctx, "templates", "read");
  const template = await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: templateId, deletedAt: null }, select: { id: true, contentJson: true, content: true, resolutionPreset: true } });
  if (!template) throw new NotFoundError("Template not found.");
  return Object.fromEntries(await loadReadablePartials(ctx, template, [...new Set(names)].slice(0, 500)));
}
