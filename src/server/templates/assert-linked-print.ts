import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";
import { linkedStrays } from "@/lib/templates/gone/linked-strays";
import { strayWithinText } from "@/lib/templates/gone/stray-within-text";
import { withoutOffSections } from "@/lib/templates/gone/without-off-sections";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "./load-partial-map";

// Refuses to publish a template that takes in a section of the library with a link that can't print, published before that was refused: no document could be made. It names the section to put right. The template's own text is checked with its input (schemas.ts).
export async function assertLinkedPrint(ctx: Ctx, doc: TiptapNode, tx: Pick<ScopedTx, "templatePartial" | "documentTemplateVersion">): Promise<void> {
  const printed = withoutOffSections(doc);
  const [first] = linkedStrays(printed, await loadPartialMap(ctx, templatePartialKeys(printed), tx));
  if (!first) return;
  const rows = await tx.templatePartial.findMany({ where: { name: { in: [first.within, first.name] } }, select: { name: true, displayName: true } });
  const called = (name: string) => rows.find((one) => one.name === name)?.displayName ?? (name || "without a name");
  throw new ValidationError("This template can't be published: " + strayWithinText(called(first.within), [called(first.name)]));
}
