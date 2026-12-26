import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "../load-partial-map";
import { templateAsSections } from "../template-as-sections";

// The wording the library has now for the sections a template on screen follows, with those inside them, by reference name. One that is gone is left out, which is how the page learns it. Somebody who
// may not read the library gets what the stored template follows, as its page gave them, and no more.
export async function refreshSectionWordings(ctx: Ctx, templateId: string, names: readonly string[]): Promise<Record<string, TiptapNode>> {
  await requirePermission(ctx, "templates", "read");
  const template = await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: templateId, deletedAt: null }, select: { id: true, contentJson: true, content: true, resolutionPreset: true } });
  if (!template) throw new NotFoundError("Template not found.");
  const wanted = [...new Set(names)].slice(0, 500);
  const known = (await hasPermission(ctx, "partials", "read")) ? null : new Set((await loadPartialMap(ctx, templatePartialKeys((await templateAsSections(ctx, template)).doc))).keys());
  return Object.fromEntries(await loadPartialMap(ctx, known ? wanted.filter((name) => known.has(name)) : wanted));
}
