import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "./load-partial-map";
import { prepareTemplateWrite } from "./prepare-template-write";

// What a save of a template stores, with the questions of its standard clauses in its question list: so making a section a standard clause
// takes no question and no question type away from its template. before: see prepareTemplateWrite.
export async function prepareTemplateSave(ctx: Ctx, doc: TiptapNode, tx?: Pick<ScopedTx, "templatePartial" | "documentTemplateVersion">, before?: unknown) {
  return prepareTemplateWrite(doc, await loadPartialMap(ctx, templatePartialKeys(doc), tx), before);
}
