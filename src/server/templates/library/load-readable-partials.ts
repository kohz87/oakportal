import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "../load-partial-map";
import { templateAsSections } from "../template-as-sections";

// The sections of the library a text on the page of a template names, with those inside them, by reference name (load-partial-map.ts). The names come from outside: somebody who may not read the library gets what the stored
// template follows, as its page gave them, and no more.
export async function loadReadablePartials(ctx: Ctx, template: Parameters<typeof templateAsSections>[1], names: readonly string[]): Promise<Map<string, TiptapNode>> {
  if (await hasPermission(ctx, "partials", "read")) return loadPartialMap(ctx, names);
  const known = await loadPartialMap(ctx, templatePartialKeys((await templateAsSections(ctx, template)).doc));
  return loadPartialMap(ctx, names.filter((name) => known.has(name)));
}
